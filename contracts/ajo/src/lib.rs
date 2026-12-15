#![no_std]
//! Ajo: rotating savings circles (ajo / esusu / susu) on Soroban.
//!
//! A circle has a fixed number of members who each pay `contribution` every
//! `period` seconds. Each round, one member takes the whole pot. The payout
//! order is drawn on-chain when the circle fills.
//!
//! Nobody has to hold the money and nobody has to chase payments:
//! - Members lock `collateral` when they join.
//! - Members give the contract a token allowance, so `settle` can pull a
//!   missed contribution automatically (auto-debit).
//! - If the allowance pull fails, the contribution comes out of that member's
//!   collateral and the miss is recorded on their on-chain reputation.
//! - `settle` is permissionless: anyone (a keeper, an agent, another member)
//!   can close a round once it is due.

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, panic_with_error, token,
    Address, Env, Map, String, Vec,
};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    NotFound = 1,
    InvalidParams = 2,
    NotOpen = 3,
    NotActive = 4,
    AlreadyMember = 5,
    NotMember = 6,
    Full = 7,
    AlreadyPaid = 8,
    NotDue = 9,
}

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Status {
    Open = 0,
    Active = 1,
    Done = 2,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Circle {
    pub id: u32,
    pub name: String,
    pub creator: Address,
    pub token: Address,
    pub contribution: i128,
    pub collateral: i128,
    pub size: u32,
    pub period: u64,
    pub status: Status,
    /// Join order while open; payout order once active.
    pub members: Vec<Address>,
    /// Zero-based index of the current round.
    pub round: u32,
    /// Timestamp after which the current round can be settled.
    pub due: u64,
    /// Members who have paid in the current round.
    pub paid: Map<Address, bool>,
    /// Collateral each member still has locked.
    pub locked: Map<Address, i128>,
    /// Rounds each member missed in this circle.
    pub missed: Map<Address, u32>,
    /// Total paid out so far.
    pub paid_out: i128,
}

#[contracttype]
#[derive(Clone, Debug, Default, Eq, PartialEq)]
pub struct Reputation {
    /// Circles finished with no missed payment.
    pub completed: u32,
    /// Payments the contract had to cover from collateral.
    pub missed: u32,
    /// Total contributed across all circles.
    pub contributed: i128,
}

#[contracttype]
enum Key {
    Count,
    Circle(u32),
    Rep(Address),
}

#[contractevent]
pub struct Created {
    #[topic]
    pub circle: u32,
    pub creator: Address,
    pub size: u32,
    pub contribution: i128,
}

#[contractevent]
pub struct Joined {
    #[topic]
    pub circle: u32,
    pub member: Address,
}

#[contractevent]
pub struct Started {
    #[topic]
    pub circle: u32,
    pub order: Vec<Address>,
    pub due: u64,
}

/// `how`: 0 = paid by the member, 1 = auto-debited, 2 = covered from collateral, 3 = unpaid.
#[contractevent]
pub struct Contributed {
    #[topic]
    pub circle: u32,
    #[topic]
    pub round: u32,
    pub member: Address,
    pub amount: i128,
    pub how: u32,
}

#[contractevent]
pub struct PaidOut {
    #[topic]
    pub circle: u32,
    #[topic]
    pub round: u32,
    pub to: Address,
    pub amount: i128,
}

#[contractevent]
pub struct Finished {
    #[topic]
    pub circle: u32,
}

const TTL_THRESHOLD: u32 = 100_000;
const TTL_EXTEND: u32 = 500_000;

#[contract]
pub struct Ajo;

fn load(env: &Env, id: u32) -> Circle {
    let key = Key::Circle(id);
    let c: Circle = env
        .storage()
        .persistent()
        .get(&key)
        .unwrap_or_else(|| panic_with_error!(env, Error::NotFound));
    env.storage()
        .persistent()
        .extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND);
    c
}

fn save(env: &Env, c: &Circle) {
    let key = Key::Circle(c.id);
    env.storage().persistent().set(&key, c);
    env.storage()
        .persistent()
        .extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND);
}

fn rep(env: &Env, who: &Address) -> Reputation {
    env.storage()
        .persistent()
        .get(&Key::Rep(who.clone()))
        .unwrap_or_default()
}

fn save_rep(env: &Env, who: &Address, r: &Reputation) {
    let key = Key::Rep(who.clone());
    env.storage().persistent().set(&key, r);
    env.storage()
        .persistent()
        .extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND);
}

fn add_contribution(env: &Env, who: &Address, amount: i128) {
    let mut r = rep(env, who);
    r.contributed += amount;
    save_rep(env, who, &r);
}

fn start(env: &Env, c: &mut Circle) {
    // Draw the payout order on-chain so the creator can't pick first.
    let mut order = c.members.clone();
    env.prng().shuffle(&mut order);
    c.members = order;
    c.status = Status::Active;
    c.round = 0;
    c.due = env.ledger().timestamp() + c.period;
    Started {
        circle: c.id,
        order: c.members.clone(),
        due: c.due,
    }
    .publish(env);
}

fn do_join(env: &Env, id: u32, member: &Address) {

    let mut c = load(env, id);
    if c.status != Status::Open {
        panic_with_error!(env, Error::NotOpen);
    }
    if c.members.contains(member) {
        panic_with_error!(env, Error::AlreadyMember);
    }
    if c.members.len() >= c.size {
        panic_with_error!(env, Error::Full);
    }
    if c.collateral > 0 {
        token::Client::new(env, &c.token).transfer(
            member,
            &env.current_contract_address(),
            &c.collateral,
        );
    }
    c.members.push_back(member.clone());
    c.locked.set(member.clone(), c.collateral);
    Joined { circle: id, member: member.clone() }.publish(env);
    if c.members.len() == c.size {
        start(env, &mut c);
    }
    save(env, &c);
}

#[contractimpl]
impl Ajo {
    /// Create a circle. The creator joins it as the first member.
    pub fn create(
        env: Env,
        creator: Address,
        name: String,
        token: Address,
        contribution: i128,
        collateral: i128,
        size: u32,
        period: u64,
    ) -> u32 {
        creator.require_auth();
        if contribution <= 0 || collateral < 0 || size < 2 || size > 20 || period == 0 {
            panic_with_error!(&env, Error::InvalidParams);
        }
        let id: u32 = env.storage().instance().get(&Key::Count).unwrap_or(0);
        env.storage().instance().set(&Key::Count, &(id + 1));
        env.storage()
            .instance()
            .extend_ttl(TTL_THRESHOLD, TTL_EXTEND);

        let c = Circle {
            id,
            name,
            creator: creator.clone(),
            token,
            contribution,
            collateral,
            size,
            period,
            status: Status::Open,
            members: Vec::new(&env),
            round: 0,
            due: 0,
            paid: Map::new(&env),
            locked: Map::new(&env),
            missed: Map::new(&env),
            paid_out: 0,
        };
        save(&env, &c);
        Created {
            circle: id,
            creator: creator.clone(),
            size,
            contribution,
        }
        .publish(&env);
        do_join(&env, id, &creator);
        id
    }

    /// Join an open circle by locking the collateral. The circle starts when it fills.
    pub fn join(env: Env, id: u32, member: Address) {
        member.require_auth();
        do_join(&env, id, &member);
    }

    /// Leave a circle that hasn't started yet and get the collateral back.
    pub fn leave(env: Env, id: u32, member: Address) {
        member.require_auth();
        let mut c = load(&env, id);
        if c.status != Status::Open {
            panic_with_error!(&env, Error::NotOpen);
        }
        let i = c
            .members
            .first_index_of(&member)
            .unwrap_or_else(|| panic_with_error!(&env, Error::NotMember));
        c.members.remove(i);
        let amount = c.locked.get(member.clone()).unwrap_or(0);
        c.locked.remove(member.clone());
        if amount > 0 {
            token::Client::new(&env, &c.token).transfer(
                &env.current_contract_address(),
                &member,
                &amount,
            );
        }
        save(&env, &c);
    }

    /// Pay this round's contribution now, without waiting for the auto-debit.
    pub fn contribute(env: Env, id: u32, member: Address) {
        member.require_auth();
        let mut c = load(&env, id);
        if c.status != Status::Active {
            panic_with_error!(&env, Error::NotActive);
        }
        if !c.members.contains(&member) {
            panic_with_error!(&env, Error::NotMember);
        }
        if c.paid.get(member.clone()).unwrap_or(false) {
            panic_with_error!(&env, Error::AlreadyPaid);
        }
        token::Client::new(&env, &c.token).transfer(
            &member,
            &env.current_contract_address(),
            &c.contribution,
        );
        c.paid.set(member.clone(), true);
        add_contribution(&env, &member, c.contribution);
        Contributed {
            circle: id,
            round: c.round,
            member,
            amount: c.contribution,
            how: 0,
        }
        .publish(&env);
        save(&env, &c);
    }

    /// Close the current round once it's due. Anyone can call it.
    ///
    /// For each member who hasn't paid: pull the contribution through their
    /// allowance; if that fails, take it from their collateral; if that is
    /// short too, the pot is smaller. Then pay the pot to this round's member.
    pub fn settle(env: Env, id: u32) -> i128 {
        let mut c = load(&env, id);
        if c.status != Status::Active {
            panic_with_error!(&env, Error::NotActive);
        }
        if env.ledger().timestamp() < c.due {
            panic_with_error!(&env, Error::NotDue);
        }
        let tok = token::Client::new(&env, &c.token);
        let me = env.current_contract_address();
        let mut pot: i128 = 0;

        for m in c.members.iter() {
            if c.paid.get(m.clone()).unwrap_or(false) {
                pot += c.contribution;
                continue;
            }
            // 1. Auto-debit through the allowance the member granted.
            if let Ok(Ok(())) = tok.try_transfer_from(&me, &m, &me, &c.contribution) {
                pot += c.contribution;
                add_contribution(&env, &m, c.contribution);
                Contributed {
                    circle: id,
                    round: c.round,
                    member: m.clone(),
                    amount: c.contribution,
                    how: 1,
                }
                .publish(&env);
                continue;
            }
            // 2. Cover it from collateral and record the miss.
            let left = c.locked.get(m.clone()).unwrap_or(0);
            let cover = if left < c.contribution { left } else { c.contribution };
            c.locked.set(m.clone(), left - cover);
            pot += cover;
            c.missed
                .set(m.clone(), c.missed.get(m.clone()).unwrap_or(0) + 1);
            let mut r = rep(&env, &m);
            r.missed += 1;
            save_rep(&env, &m, &r);
            Contributed {
                circle: id,
                round: c.round,
                member: m.clone(),
                amount: cover,
                how: if cover > 0 { 2 } else { 3 },
            }
            .publish(&env);
        }

        let to = c.members.get(c.round).unwrap();
        if pot > 0 {
            tok.transfer(&me, &to, &pot);
        }
        c.paid_out += pot;
        PaidOut {
            circle: id,
            round: c.round,
            to,
            amount: pot,
        }
        .publish(&env);

        c.round += 1;
        c.paid = Map::new(&env);
        if c.round >= c.size {
            c.status = Status::Done;
            for m in c.members.iter() {
                let left = c.locked.get(m.clone()).unwrap_or(0);
                if left > 0 {
                    tok.transfer(&me, &m, &left);
                }
                c.locked.set(m.clone(), 0);
                if c.missed.get(m.clone()).unwrap_or(0) == 0 {
                    let mut r = rep(&env, &m);
                    r.completed += 1;
                    save_rep(&env, &m, &r);
                }
            }
            Finished { circle: id }.publish(&env);
        } else {
            c.due += c.period;
        }
        save(&env, &c);
        pot
    }

    pub fn circle(env: Env, id: u32) -> Circle {
        load(&env, id)
    }

    pub fn count(env: Env) -> u32 {
        env.storage().instance().get(&Key::Count).unwrap_or(0)
    }

    pub fn reputation(env: Env, who: Address) -> Reputation {
        rep(&env, &who)
    }
}

#[cfg(test)]
mod test;

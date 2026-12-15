#![cfg(test)]
extern crate std;

use super::*;
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    token::{StellarAssetClient, TokenClient},
    Address, Env, String,
};

const WEEK: u64 = 7 * 24 * 60 * 60;
const C: i128 = 50_0000000; // 50 USDC (7 decimals)
const COLL: i128 = 50_0000000;

struct Setup {
    env: Env,
    ajo: AjoClient<'static>,
    token: TokenClient<'static>,
    members: std::vec::Vec<Address>,
}

fn setup(n: usize, with_allowance: bool) -> Setup {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().set_timestamp(1_000_000);

    let admin = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(admin);
    let token = TokenClient::new(&env, &sac.address());
    let minter = StellarAssetClient::new(&env, &sac.address());

    let ajo_id = env.register(Ajo, ());
    let ajo = AjoClient::new(&env, &ajo_id);

    let members: std::vec::Vec<Address> = (0..n).map(|_| Address::generate(&env)).collect();
    for m in &members {
        minter.mint(m, &1_000_0000000);
        if with_allowance {
            token.approve(m, &ajo_id, &(C * n as i128), &1_000_000);
        }
    }
    Setup {
        env,
        ajo,
        token,
        members,
    }
}

fn make_circle(s: &Setup) -> u32 {
    let n = s.members.len() as u32;
    let id = s.ajo.create(
        &s.members[0],
        &String::from_str(&s.env, "Yaba Ajo"),
        &s.token.address,
        &C,
        &COLL,
        &n,
        &WEEK,
    );
    for m in &s.members[1..] {
        s.ajo.join(&id, m);
    }
    id
}

fn next_week(env: &Env) {
    env.ledger().with_mut(|l| l.timestamp += WEEK);
}

#[test]
fn fills_and_starts_with_shuffled_order() {
    let s = setup(4, true);
    let id = make_circle(&s);
    let c = s.ajo.circle(&id);
    assert_eq!(c.status, Status::Active);
    assert_eq!(c.members.len(), 4);
    for m in &s.members {
        assert!(c.members.contains(m));
    }
    // collateral locked
    assert_eq!(s.token.balance(&s.ajo.address), COLL * 4);
}

#[test]
fn full_cycle_with_auto_debit_pays_everyone_once() {
    let s = setup(4, true);
    let start: std::vec::Vec<i128> = s.members.iter().map(|m| s.token.balance(m)).collect();
    let id = make_circle(&s);

    for _ in 0..4 {
        next_week(&s.env);
        assert_eq!(s.ajo.settle(&id), C * 4);
    }
    let c = s.ajo.circle(&id);
    assert_eq!(c.status, Status::Done);
    assert_eq!(c.paid_out, C * 16);
    // Everyone paid 4 × C and received 4 × C once, and got collateral back.
    for (i, m) in s.members.iter().enumerate() {
        assert_eq!(s.token.balance(m), start[i]);
        let r = s.ajo.reputation(m);
        assert_eq!(r.completed, 1);
        assert_eq!(r.missed, 0);
        assert_eq!(r.contributed, C * 4);
    }
    assert_eq!(s.token.balance(&s.ajo.address), 0);
}

#[test]
fn manual_contribution_is_not_debited_twice() {
    let s = setup(3, true);
    let id = make_circle(&s);
    let m = &s.members[1];
    let before = s.token.balance(m);
    s.ajo.contribute(&id, m);
    next_week(&s.env);
    s.ajo.settle(&id);
    let recipient = s.ajo.circle(&id).members.get(0).unwrap();
    let got = if &recipient == m { C * 3 } else { 0 };
    assert_eq!(s.token.balance(m), before - C + got);
}

#[test]
fn missed_payment_is_covered_by_collateral() {
    let s = setup(3, true);
    let id = make_circle(&s);
    // Member 2 revokes the allowance and empties their wallet.
    let bad = &s.members[2];
    s.token.approve(bad, &s.ajo.address, &0, &1_000_000);
    let sink = Address::generate(&s.env);
    s.token.transfer(bad, &sink, &s.token.balance(bad));

    next_week(&s.env);
    // Pot is still full: the miss came out of collateral.
    assert_eq!(s.ajo.settle(&id), C * 3);
    let c = s.ajo.circle(&id);
    assert_eq!(c.locked.get(bad.clone()).unwrap(), COLL - C);
    assert_eq!(c.missed.get(bad.clone()).unwrap(), 1);
    assert_eq!(s.ajo.reputation(bad).missed, 1);

    // Next round the collateral is gone, so the pot is short by one share.
    next_week(&s.env);
    assert_eq!(s.ajo.settle(&id), C * 2);
}

#[test]
fn cannot_settle_before_due() {
    let s = setup(2, true);
    let id = make_circle(&s);
    assert_eq!(
        s.ajo.try_settle(&id).unwrap_err().unwrap(),
        Error::NotDue.into()
    );
}

#[test]
fn cannot_join_twice_or_when_full() {
    let s = setup(2, true);
    let id = s.ajo.create(
        &s.members[0],
        &String::from_str(&s.env, "Pair"),
        &s.token.address,
        &C,
        &COLL,
        &3,
        &WEEK,
    );
    assert_eq!(
        s.ajo.try_join(&id, &s.members[0]).unwrap_err().unwrap(),
        Error::AlreadyMember.into()
    );
    s.ajo.join(&id, &s.members[1]);
    let third = Address::generate(&s.env);
    StellarAssetClient::new(&s.env, &s.token.address).mint(&third, &COLL);
    s.ajo.join(&id, &third);
    let fourth = Address::generate(&s.env);
    assert_eq!(
        s.ajo.try_join(&id, &fourth).unwrap_err().unwrap(),
        Error::NotOpen.into()
    );
}

#[test]
fn leave_refunds_collateral_before_start() {
    let s = setup(2, true);
    let id = s.ajo.create(
        &s.members[0],
        &String::from_str(&s.env, "Solo"),
        &s.token.address,
        &C,
        &COLL,
        &3,
        &WEEK,
    );
    let before = s.token.balance(&s.members[0]);
    s.ajo.leave(&id, &s.members[0]);
    assert_eq!(s.token.balance(&s.members[0]), before + COLL);
    assert_eq!(s.ajo.circle(&id).members.len(), 0);
}

#[test]
fn rejects_bad_params() {
    let s = setup(1, false);
    let r = s.ajo.try_create(
        &s.members[0],
        &String::from_str(&s.env, "x"),
        &s.token.address,
        &0,
        &COLL,
        &3,
        &WEEK,
    );
    assert_eq!(r.unwrap_err().unwrap(), Error::InvalidParams.into());
}

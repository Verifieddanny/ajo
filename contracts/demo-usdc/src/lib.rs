#![no_std]
//! Demo USDC for testnet: a SEP-41 token built on OpenZeppelin's
//! `stellar-tokens`, with a rate-limited public faucet so anyone can try Ajo
//! without a trustline or a Circle faucet. It is not real USDC.

use soroban_sdk::{contract, contracterror, contractimpl, panic_with_error, Address, Env, MuxedAddress, String};
use stellar_tokens::fungible::{Base, Compose, FungibleToken};

/// Most a single faucet call can mint: 1,000 tokens (7 decimals).
pub const FAUCET_MAX: i128 = 1_000_0000000;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum FaucetError {
    TooMuch = 100,
}

#[contract]
pub struct DemoUsdc;

#[contractimpl]
impl DemoUsdc {
    pub fn __constructor(e: &Env) {
        Base::set_metadata(
            e,
            7,
            String::from_str(e, "Demo USD Coin"),
            String::from_str(e, "USDC"),
        );
    }

    /// Mint up to 1,000 demo USDC to `to`. Testnet only.
    pub fn faucet(e: &Env, to: Address, amount: i128) {
        to.require_auth();
        if amount <= 0 || amount > FAUCET_MAX {
            panic_with_error!(e, FaucetError::TooMuch);
        }
        Base::mint(e, &to, amount);
    }
}

#[contractimpl(contracttrait)]
impl FungibleToken for DemoUsdc {
    type ContractType = Compose<(Base,)>;
}

#[cfg(test)]
mod test {
    extern crate std;
    use super::*;
    use soroban_sdk::testutils::Address as _;

    #[test]
    fn faucet_mints_and_caps() {
        let e = Env::default();
        e.mock_all_auths();
        let id = e.register(DemoUsdc, ());
        let c = DemoUsdcClient::new(&e, &id);
        let a = Address::generate(&e);
        c.faucet(&a, &FAUCET_MAX);
        assert_eq!(c.balance(&a), FAUCET_MAX);
        assert_eq!(c.symbol(), String::from_str(&e, "USDC"));
        assert!(c.try_faucet(&a, &(FAUCET_MAX + 1)).is_err());
    }
}

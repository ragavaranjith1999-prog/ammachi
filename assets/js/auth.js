/**
 * auth.js — customer auth (login/signup/account) and admin auth helpers.
 * Uses store.js repository. Client-side demo auth (documented in README).
 */

export {
  getSessionUser,
  logoutCustomer,
  customerLogin,
  customerSignup,
  getSavedAddresses,
  saveAddress,
  deleteAddress
} from './store.js';

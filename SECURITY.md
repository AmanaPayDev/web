# Security policy

AmanaPay is payment software, so security reports matter even though this code is not run with
real money by its authors.

## Reporting a vulnerability

Please **do not open a public issue**. Report it privately through GitHub: on the repository's
**Security** tab, choose **Report a vulnerability**. Include what you found, how to reproduce it,
and the impact you expect. We aim to reply within a week.

Things we especially want to hear about:

- anything that moves money without the payer's strong authentication (PIN or biometric), twice,
  or into the wrong wallet; ledger entries that don't balance;
- bypassing the account limits, idempotency, the single-use QR / NFC tokens, or authorization
  (acting on someone else's wallet, invoice, card, bank account or dispute);
- leaking secrets, tokens, PINs, full RIBs, national ID numbers or card data, in responses or logs.

## Out of scope

- The **sandbox** card gateway and bank payout are simulations by design: they accept test cards
  and pay nothing out.
- The development fallback secrets are refused outside `APP_ENV=development` / `test`.
- The demo fraud model is trained on synthetic data; evading it is expected and is not a
  vulnerability in itself (see the model card).

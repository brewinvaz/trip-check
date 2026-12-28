# Security

## Report a problem

Use [a private report on GitHub](https://github.com/brewinvaz/trip-check/security/advisories/new), and please don't open a public issue. Say what you did and what you saw.

## What is stored

| What                                       | Why                          | Until                                        |
| ------------------------------------------ | ---------------------------- | -------------------------------------------- |
| Email address                              | To sign in                   | You delete the account                       |
| Commutes                                   | To answer "is my trip okay?" | You delete them or the account               |
| Which alerts you were told about           | So nobody is told twice      | You delete the account                       |
| Days you were told when to leave           | So nobody is told twice      | 30 days, or you delete the account           |
| A device's notification address            | To reach it                  | You turn notifications off, or sign out      |
| Sign-in codes and sessions, only as hashes | To check them                | 10 minutes for a code, 90 days for a session |

Saved stops, stations and routes stay in your browser. Your location is asked for after a tap, sent once and not kept. You can download or delete everything from the You screen.

The public site, tripcheck.bluemintiq.com, is behind Cloudflare. Cloudflare can add its own Web Analytics script to the pages, which counts visits and measures how fast pages load. The script isn't part of this repository, and a copy that you run yourself doesn't have it.

## How it is protected

- There are no passwords. A code has six digits, works once, lasts 10 minutes and allows five tries. Asking for codes is limited for each address and each network.
- The session cookie can't be read by scripts, is only sent over HTTPS in production, and isn't sent by other sites.
- Every commute is looked up together with its owner, so another person's gives "not found".
- Changes are refused when they come from another site.
- Database queries always pass values separately from the text of the query.
- Keys live in the host's settings and never in this repository.

## Known limits

- Anyone who can read your email can sign in as you.
- The keys that sign notifications are kept in the database, so whoever can read the database could send notifications to subscribed devices.
- There is no CAPTCHA. The limits on codes are the only brake on automated sign-ups.

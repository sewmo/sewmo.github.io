---
title: "Invented note about routing"
subject: "Networking"
order: 1
updated: 2026-12-01
page: 1
---

This text is invented for the tests. A router joins two networks, such as 192.168.1.0/24 and 10.0.0.0/8.

## A table that is wide

| Protocol | Number | Purpose of the protocol in one long line | Port | Another column | And another |
| - | - | - | - | - | - |
| TCP | 6 | Reliable delivery, in the right order | 443 | something | something else |

A second table, with an empty corner:

| | Layer |
| - | - |
| IP | 3 |

### Code

```bash
ip route add 192.168.200.0/24 via 192.168.100.254 dev enp0s31f6 proto static metric 100 onlink
```

> A remark.

- One
- Two, with `inline code`

---
draft: true
order: 2
pair: orange
title: SSH honeypot
summary: Cowrie pretends to be a poorly protected Linux machine and records what intruders type.
fact: 139,553 login attempts, 26 Nov to 29 Dec
facts:
  - { label: Built with, text: "Cowrie, Grafana Alloy, Loki, Grafana, Docker Compose" }
  - { label: My part, text: "I set it up and run it. Claude helped me trace one fault, described below, and counted the numbers on this page." }
---

Every SSH server on the public internet gets login attempts from bots. Guides tell you how to keep them out. I wanted to know what they do once they believe they’re in.

## 139,553 login attempts, 26 November to 29 December

<figure data-show="days">

Login attempts per day. An attempt is one password or key, whether Cowrie accepted it or not. It let in almost all of them, on purpose. Connections from my own network and log lines stored twice aren’t counted. The gap is [explained below](#five-days-without-a-visitor).

</figure>

## What they type

| Command | Sessions | What the bot wanted |
|---|---|---|
| `uname`, with various options | 79,938 | Which system this is |
| `echo -e "\x6F\x6B"` | 28,081 | Prints “ok”, to see whether commands run |
| `echo xsec` | 4,929 | The same test with another word |
| A long script of small tests | 4,808 | Sums, functions and files, to see whether the shell is real |
| `… >> .ssh/authorized_keys` | 89 | Replaces the login keys with its own, so it can come back |

<aside>

A typical session lasted 1.5 seconds, and 19% of them ran no command at all.

Of the rest, 96% ran a single command and left. All the “ok” tests came from two addresses.

The last row is rare, but it’s the one that would do damage on a real server.

</aside>

## One session, start to finish

12 seconds on 27 November. The same script came 30 times, from 27 addresses. The longest command is shortened here.

| Time | What it does | What it means |
|---|---|---|
| 1.6 s | Tries a first password | Refused |
| 2.9 s | Tries a second password | Cowrie lets it in |
| 3.6 s | `/ip cloud print` | A MikroTik command. Is this a router? |
| 4.5 s | `ifconfig` | Network interfaces |
| 5.5 s | `uname -a`, then `cat /proc/cpuinfo` | System and processor |
| 7.5 s | `ps \| grep '[Mm]iner'`, then again with `ps -ef` | Is somebody already mining cryptocurrency here? |
| 9.6 s | `ls -la ~/.local/share/TelegramDesktop/tdata … /dev/ttyGSM* … /var/spool/sms/* …` | Telegram accounts, and modems that can send texts |
| 10.6 s | `locate D877F783D5D3EF8Cs` | A Telegram file, anywhere on the disk |
| 11.6 s | `echo Hi \| cat -n` | Does the shell really run commands? |
| 11.9 s | Disconnects | |

## The path of a log line

Once a bot is in, Cowrie gives it a shell, a file system and commands that respond. None of it is real. A real shell could be used to attack somebody else.

The honeypot has a virtual machine to itself. Logs are pushed out of it, and nothing in the homelab depends on it, so I can delete the machine and start again.

<aside>

```yaml
alloy:
  image: grafana/alloy
  volumes:
    - ./log:/logs:ro  # read only
```

Alloy may read Cowrie’s log folder but can’t change it. The version is left out here.

</aside>

<figure data-show="path">

- **Cowrie** pretends to be a Linux machine and writes down what it is told
- **Alloy** reads each new line of the log and labels it
- **Loki** stores the lines so they can be searched
- **Grafana** draws the four dashboards I made

</figure>

## Five days without a visitor

From the afternoon of 12 December to the afternoon of 17 December 2026, it recorded nothing. The virtual machine had lost its route to the internet, so no bot could reach it.

I gave the machine a fixed address and gateway, and pinned the container versions so an update can’t change it unnoticed. Claude helped me work through the missing logs.

## What’s next

An alert for hours without a single visitor is still on my list.

I’m also going to write the program that turns these logs into weekly statistics, and publish what I find in The Packet Ledger.

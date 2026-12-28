---
draft: true
order: 2
pair: orange
title: SSH honeypot
what: A server that wants to be broken into
summary: Cowrie pretends to be a poorly protected Linux machine and records what intruders type. Alloy and Loki collect the logs, and I read them in four Grafana dashboards I set up.
status: Recording. Research based on it comes next
sheet:
  - { label: Built with, text: "Cowrie, Grafana Alloy, Loki, Grafana, Docker Compose" }
  - { label: State, text: Recording. The research based on it comes next }
  - { label: My part, text: "I set it up and run it. Claude helped me trace one fault, described below" }
---

## Why I built it

Every SSH server on the public internet gets login attempts from bots. Guides tell you how to keep them out. I wanted to know what they do once they believe they’re in.

## How it works

Cowrie answers like an ordinary SSH server. When a bot guesses a password, it gets a shell, a file system and commands that respond. None of it is real. Every login, command and download is recorded instead.

<aside>

**Why a fake shell?** A real one could be used to attack somebody else. Cowrie imitates the commands, so there’s no real system behind them to take over.

</aside>

The logs then leave the machine and end up somewhere I can search them.

<figure class="chain">
<ol>
<li><b>Cowrie</b><span>pretends to be a Linux machine and writes down what it is told</span></li>
<li><b>Alloy</b><span>reads each new line of the log and labels it</span></li>
<li><b>Loki</b><span>stores the lines so they can be searched</span></li>
<li><b>Grafana</b><span>draws the dashboards</span></li>
</ol>
<figcaption>Figure 1. The path of a log line. Cowrie and Alloy run on the honeypot’s own virtual machine, Loki and Grafana on another.</figcaption>
</figure>

The honeypot has a virtual machine to itself, separated from the rest of the homelab. Alloy may read Cowrie’s log folder but can’t change it:

```yaml
alloy:
  image: grafana/alloy
  volumes:
    - ./log:/logs:ro    # read only
```

<aside>

**One direction.** Logs are pushed out of the honeypot. Nothing in the homelab depends on it, so I can delete the machine and start again.

</aside>

## What I look at

I made four dashboards, from the general to the specific: an overview, the passwords and files that were used, everything one attacker did, and a single session from start to finish.

## What went wrong

From 12 to 17 December 2026 it recorded nothing. The virtual machine had lost its route to the internet, so no bot could reach it.

<aside>

**What I took from it.** Silence is a fault too. An alert for hours without a single visitor is still on my list.

</aside>

I gave the machine a fixed address and gateway, and pinned the container versions so an update can’t change it unnoticed. Claude helped me work through the missing logs.

## What’s next

I’m going to write the program that turns these logs into weekly statistics, and publish what I find in The Packet Ledger.

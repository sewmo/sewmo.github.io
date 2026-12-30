---
draft: true
order: 1
pair: blue
title: Homelab
summary: Proxmox on a small office PC, running DNS, a VPN, monitoring and files. I planned it, I run it, and I fix it.
fact: Running every day
facts:
  - { label: Hardware, text: "Dell OptiPlex 5055, Ryzen 5 1600, 32 GB of memory, one SSD and one hard drive" }
  - { label: Built with, text: "Proxmox, Debian, Docker Compose" }
  - { label: State, text: "Running every day. I planned it, I run it, and I fix it when it breaks." }
---

Proxmox on a small office PC, with virtual machines and containers for DNS, VPN access, a reverse proxy, monitoring, files and documentation.

I wanted to learn system administration on something I depend on. When DNS stops at home, everybody notices, so I have to understand why it stopped.

## The main services

<figure data-show="map"></figure>

I connect through a WireGuard tunnel. Pi-hole answers the name lookup, the reverse proxy passes the request to the right service, and the page opens as if I were at home.

## What shares a machine with what

Everything runs on one office PC, so the interesting part is deciding what shares a machine with what.

Services the whole network needs, such as DNS and the VPN, each have a small container of their own. I can restart one without touching the others. Applications such as BookStack and Seafile run in Docker, together on one virtual machine.

<aside>

Proxmox runs LXC containers, which behave like small Linux machines. Docker containers hold a single application. I use both, for different jobs.

The honeypot is the exception. It has a virtual machine to itself, because it’s the one service that strangers are meant to reach.

</aside>

## How I know it’s healthy

Three exporters publish numbers: one about the machine, one about the Docker containers and one about Proxmox. Prometheus collects them, Grafana draws them, and Alertmanager sends me a message on Discord when a rule is broken.

A disk can fill for a moment and empty again, so this alert only fires if the problem lasts five minutes.

<aside>

```yaml
- alert: HighFilesystemUsage
  expr: |
    (1 - node_filesystem_avail_bytes
       / node_filesystem_size_bytes)
    * 100 > 80
  for: 5m
```

The rule for a disk that is filling up, without the part that ignores temporary file systems.

</aside>

## Where it falls short

There is one SSD and one hard drive, so a failed disk means downtime. The SSD is also nearly full: every bit of it is assigned, and the space shared by the virtual machines is mostly used. The hard drive belongs entirely to the Docker machine, which needs the most room.

## What’s next

A separate machine as router and firewall, a managed switch so I can divide the network with VLANs, and a larger disk. I’m waiting for a good offer before I buy them. The VLANs are also what I’m studying for the CCNA.

---
draft: true
order: 4
pair: brown
title: pcat
what: My own take on netcat, in C
summary: Opens connections, waits for them, runs a small chat server and scans ports, with up to 1,000 connection attempts at the same time.
status: TCP works. UDP listening and SYN scans aren’t done
source: https://github.com/sewmo/pcat
sheet:
  - { label: Built with, text: "C and POSIX sockets, Make. Runs on Linux" }
  - { label: Works, text: "TCP connections, listening, the chat server, basic TCP scans" }
  - { label: Doesn’t yet, text: "Listening over UDP, SYN and UDP scans. The scanner can miss slow ports" }
---

## Why I built it

netcat is the tool I reach for when I want to know whether two machines can talk. Writing my own version meant learning what happens between “connect” and “connected”.

## How it works

The same program can be either end of a connection:

```sh
./pcat example.com 80             # connect to a host
./pcat -l 1337                    # wait for a connection
./pcat -c -k 1337                 # start a chat server
./pcat -sT -r 1-1024 192.0.2.1    # scan ports
```

The chat server handles all its clients in one loop. `poll()` waits on every connection at once and says which of them has something to read, so nobody has to wait for somebody else.

## Scanning without waiting

Trying ports one after another is slow, because each silent port costs the full waiting time. pcat starts up to 1,000 connections without waiting for any of them, then asks which ones succeeded.

<aside>

**No root needed.** This scan makes ordinary connections. A SYN scan is faster and stops halfway, but it needs raw sockets, and those need root.

</aside>

## What I’d fix first

The scanner asks only once per batch. If one port answers quickly, the slower ones in the same batch can be reported as closed even though they’re open. It should keep asking until every port has answered or run out of time.

It also skips the last port of a range, a classic mistake with `<` where `<=` was needed.

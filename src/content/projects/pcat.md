---
draft: true
order: 4
pair: brown
title: pcat
summary: My own take on netcat, in C. It opens connections, runs a small chat server and scans ports.
fact: Up to 1,000 connection attempts at once
source: https://github.com/sewmo/pcat
facts:
  - { label: Built with, text: "C and POSIX sockets, Make. Runs on Linux" }
  - { label: Works, text: "TCP connections, listening, the chat server, basic TCP scans" }
  - { label: Doesn’t yet, text: "Listening over UDP, SYN and UDP scans" }
---

My own take on netcat, in C. It opens connections, waits for them, runs a small chat server and scans ports.

netcat is the tool I reach for when I want to know whether two machines can talk. Writing my own version meant learning what happens between “connect” and “connected”.

## The same program at both ends

<figure data-show="ends">

### One waits

```sh
./pcat -l 1337
```

### The other connects

```sh
./pcat 192.0.2.1 1337
```

The address is an example, reserved for documentation.

</figure>

## A chat server in one loop

The chat server handles all its clients in one loop. `poll()` waits on every connection at once and says which of them has something to read, so nobody has to wait for somebody else.

<aside>

```sh
./pcat -c -k 1337   # start a chat server
```

</aside>

## Scanning without waiting

Trying ports one after another is slow, because each silent port costs the full waiting time. pcat starts up to 1,000 connections without waiting for any of them, then asks which ones succeeded.

This scan makes ordinary connections, so it needs no special rights. A SYN scan is faster and stops halfway, but it needs raw sockets, and those need root or the `CAP_NET_RAW` capability.

```sh
./pcat -sT -r 1-1024 192.0.2.1   # scan ports
```

<aside>

<figure data-show="scan"></figure>

</aside>

## What I’d fix first

### Slow ports can look closed

The scanner asks only once per batch. If one port answers quickly, the slower ones in the same batch can be reported as closed even though they’re open. It should keep asking until every port has answered or run out of time.

### The last port is skipped

It also skips the last port of a range, a classic mistake with `<` where `<=` was needed. In the scan above, that means port 1024 is never tried.

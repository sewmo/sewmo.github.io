---
draft: true
order: 3
pair: green
title: pcap
what: A packet capture tool in C
summary: Prints the packets crossing a network interface, with their MAC addresses, IP addresses and ports. It uses libpcap to capture, and reads the Ethernet, IP, TCP, UDP and ICMP headers itself.
status: Captures and filters. Saving to a file isn’t done
source: https://github.com/sewmo/pcap
sheet:
  - { label: Built with, text: "C, libpcap, Make. Runs on Linux" }
  - { label: Works, text: "Capturing, filter expressions, choosing the interface, limiting the number of packets" }
  - { label: Doesn’t yet, text: "Saving to a file, IPv6 and ARP. It exits when it meets a protocol it doesn’t know" }
---

## Why I built it

I wanted to see what tools like tcpdump and Wireshark see. Reading about a packet header is one thing. Finding the right byte in memory is another.

## How it works

libpcap hands the program each packet as a plain row of bytes. Everything after that is up to me: where one header ends, the next one begins.

<figure class="bytes">
<ol>
<li style="flex:14"><b>Ethernet</b><span>14 bytes</span></li>
<li style="flex:20"><b>IPv4</b><span>20 to 60 bytes</span></li>
<li style="flex:20"><b>TCP</b><span>20 to 60 bytes</span></li>
<li style="flex:30" class="data"><b>Payload</b><span>the rest</span></li>
</ol>
<figcaption>Figure 1. A TCP packet as it arrives. Two of the three headers have no fixed length, so each has to say how long it is.</figcaption>
</figure>

The Ethernet header always has the same size, so the IP header starts at byte 14. From there on, the program has to calculate:

```c
ip = (struct ip_header_t*)(packet + SIZE_ETHERNET);
size_ip = IP_HL(ip)*4;
```

<aside>

**Why times four?** The length field is only four bits, so it can’t count higher than 15. It counts groups of four bytes instead, which makes 60 the largest possible header.

</aside>

The protocol number in the IP header then says whether to read TCP, UDP or ICMP next.

## What I’d fix first

A packet that isn’t TCP, UDP or ICMP over IPv4 makes the program exit. On a normal network, ARP appears within seconds, so capturing without a filter doesn’t last long. Printing “unknown” and carrying on would be better.

The payload size of UDP packets is also wrong. I read the length field without converting it from network byte order.

<aside>

**Byte order.** Networks send the largest part of a number first. Most PCs store the smallest part first. Forget to convert, and 8 becomes 2048.

</aside>

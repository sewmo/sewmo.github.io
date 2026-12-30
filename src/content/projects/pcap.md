---
draft: true
order: 3
pair: green
title: pcap
summary: A packet capture tool in C. It reads the Ethernet, IP, TCP, UDP and ICMP headers itself.
fact: Captures and filters. Saving to a file isn’t done
source: https://github.com/sewmo/pcap
facts:
  - { label: Built with, text: "C, libpcap, Make. Runs on Linux" }
  - { label: Works, text: "Capturing, filter expressions, choosing the interface, limiting the number of packets" }
  - { label: Doesn’t yet, text: "Saving to a file, IPv6 and ARP" }
---

A packet capture tool in C. It prints the packets crossing a network interface, with their MAC addresses, IP addresses and ports. It uses libpcap to capture, and reads the Ethernet, IP, TCP, UDP and ICMP headers itself.

I wanted to see what tools like tcpdump and Wireshark see.

## An example packet, all 70 bytes of it

<figure data-show="packet">

This packet is an example, not a capture. Its addresses are reserved for documentation, and its lengths and checksums are correct.

</figure>

## Where one header ends

libpcap hands the program each packet as a plain row of bytes. Everything after that is up to me: where one header ends, the next one begins.

Without a VLAN tag, the Ethernet header is always 14 bytes long, so the IP header starts at byte 14. From there on, the program has to calculate. The protocol number in the IP header then says whether to read TCP, UDP or ICMP next.

<aside>

```c
ip = (struct ip_header_t*)(packet + SIZE_ETHERNET);
size_ip = IP_HL(ip)*4;
```

Why times four? The length field is only four bits, so it can’t count higher than 15. It counts groups of four bytes instead. The example has `45` there: version 4, length 5, so 20 bytes.

</aside>

## What I’d fix first

### One ARP packet ends the capture

A packet that isn’t TCP, UDP or ICMP over IPv4 makes the program exit. On a normal network, ARP appears within seconds, so capturing without a filter doesn’t last long. Printing “unknown” and carrying on would be better.

### UDP payload sizes are wrong

I read the length field without converting it from network byte order. Networks send the largest part of a number first, and most PCs store the smallest part first. Forget to convert, and 8 becomes 2048.

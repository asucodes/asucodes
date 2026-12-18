<div align="center">
  <img src="./assets/city-beneath-interface.gif" alt="The City Beneath the Interface: a night-time cutaway city with an underground river, tunnels and illuminated research districts" width="100%" />
</div>

<div align="center">
  <sub>FIELD ATLAS 001 · AN ONGOING SURVEY OF INVISIBLE INFRASTRUCTURE</sub>
</div>

# The City Beneath the Interface

Most of a system is hidden from view.

The interface is the street level. Underneath it are the signals, protocols, trust boundaries, filesystems and small mechanisms that make the whole thing work. I spend my time exploring that lower city: understanding how it behaves, finding where its assumptions break, and building instruments to inspect it.

I'm **asu**, an undergraduate at **IIT Kanpur**, studying Intelligent Systems. My current interests sit around security research, fuzzing, systems programming, networking and web engineering.

---

## Districts under observation

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="https://github.com/asucodes/OpenIntercept">
        <img src="./assets/district-signal-tower.svg" alt="The Signal Tower" width="100%" />
      </a>
      <b><a href="https://github.com/asucodes/OpenIntercept">01 · The Signal Tower — OpenIntercept</a></b><br />
      A control point at the boundary between AI agents and their tools. Inspect, edit, spoof or drop tool calls before they reach the model.
    </td>
    <td width="50%" valign="top">
      <a href="https://github.com/asucodes/honeybe">
        <img src="./assets/district-apiary.svg" alt="The Apiary" width="100%" />
      </a>
      <b><a href="https://github.com/asucodes/honeybe">02 · The Apiary — honeybe</a></b><br />
      An intelligent bug bounty opportunity index, comparing programs by payout reliability, crowding, response and scope fit.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="https://github.com/asucodes/HousemanFS">
        <img src="./assets/district-underworks.svg" alt="The Underworks" width="100%" />
      </a>
      <b><a href="https://github.com/asucodes/HousemanFS">03 · The Underworks — HousemanFS</a></b><br />
      Read-only filesystem accounting for Windows. Follow every byte, verify what can actually be reclaimed, and explain the result.
    </td>
    <td width="50%" valign="top">
      <a href="https://github.com/asucodes/streamit">
        <img src="./assets/district-broadcast-pier.svg" alt="The Broadcast Pier" width="100%" />
      </a>
      <b><a href="https://github.com/asucodes/streamit">04 · The Broadcast Pier — streamit</a></b><br />
      A real-time WebRTC watch party for sharing a screen or camera and interacting with people watching live.
    </td>
  </tr>
</table>

## Dispatches from other districts

Not every expedition happens inside my own repositories. A few upstream contributions:

- **Open5GS:** [Added Diameter fuzzers for S6a, Gx, Rx and Cx](https://github.com/open5gs/open5gs/pull/5247).
- **freeDiameter:** [Fixed invalid AVP results from `fd_msg_search_avp()`](https://github.com/freeDiameter/freeDiameter/pull/107) and [UBSan reports in dictionary construction and lookup](https://github.com/freeDiameter/freeDiameter/pull/106).
- **Minder:** [Disabled yq environment and file operators in remediation](https://github.com/mindersec/minder/pull/7577).
- **QEMU AFL++:** [Attached the persistent sync word by its offset in the map](https://github.com/AFLplusplus/qemuafl/pull/89).

## Side streets

A few smaller paths worth exploring: [bypass-DPI-on-firewalls](https://github.com/asucodes/bypass-DPI-on-firewalls) · [dumb-oedipus-wordle-engine](https://github.com/asucodes/dumb-oedipus-wordle-engine).

---

<div align="center">
  <sub>FIELD NOTES, EXPERIMENTS & OCCASIONAL FINDS</sub><br />
  <a href="https://blog.onepetaflop.in">onepetaflop.in</a> · <a href="https://github.com/asucodes">GitHub</a>
  <br /><br />
  <sub>There is always more beneath the surface.</sub>
</div>

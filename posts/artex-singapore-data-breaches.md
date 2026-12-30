---
title: "ARTEX: The Agentic Hacking Framework Behind Singapore's Data Breaches"
description: It's open source, has about 58,000 stars on GitHub, and does most of the hacking by itself.
date: 2026-12-30
author: hdbcat
topics: AI agents, Privacy, Security
cover: /images/artex-singapore-data-breaches/cover.png
coverAlt: An ID badge with a robot's portrait and a yellow car
---

At the end of November 2026, customers of Jett Barbecue, a home barbecue business in Singapore, got [WhatsApp messages](https://www.channelnewsasia.com/singapore/atlas-kitchen-cyberattack-data-compromised-khao-jett-barbecue-epikebabs-6642301) that quoted their real orders and threatened to cancel them unless they paid a €200 deposit.

The order details came from a breach at [Atlas Kitchen](https://www.channelnewsasia.com/singapore/atlas-kitchen-cybersecurity-breach-data-6694886), the ordering platform that Jett Barbecue uses, where someone had used stolen credentials to copy the records of about 340,000 diners.

More breaches followed in December. Changi Airport lost the passport and booking details of [about 1.7 million passengers](https://www.channelnewsasia.com/singapore/changi-airport-cybersecurity-data-passport-6688226). Parking.sg, the government's parking app, lost records of where and when [about 38,700 vehicles](https://opengovsg.substack.com/p/parkingsg-security-incident-how-did) had parked. NHG Health, which runs public hospitals, said that someone had accessed the personal data of [about 1.1 million people](https://www.channelnewsasia.com/singapore/nhg-cybersecurity-incident-personal-data-synpaxe-6735791), including codes for their chronic diseases.

**On December 27, [Singapore's police and Cyber Security Agency](https://www.police.gov.sg/media-hub/news/2026/12/20261227_joint_advisory_by_the_singapore_police_force_spf_and_the_cyber_security_agency_of_singapore_csa_on_investigations_into_the_cyberattacks_in_singapore_including_the_use_of_agentic_offensive_frameworks_such_as_artex) said that the criminals behind the recent breaches had used agentic offensive frameworks, particularly ARTEX, an open-source project with about 58,000 stars on GitHub.**

## What is ARTEX?

[ARTEX](https://github.com/BaaRai/ARTEX) is a multi-agent framework for penetration testing. You give it a web app and a goal, such as reading records that only staff should see, and its LLM agents plan and carry out the attack. ARTEX records every vulnerability they find:

![A table of vulnerabilities with their severity, address, and status. Two are critical, and the rest are high, including default credentials, a weak JWT, an IDOR, and SQL injection](/images/artex-singapore-data-breaches/artex-findings.webp "ARTEX's findings page, with sample data from its GitHub repo.")

After ARTEX was used in attacks, the original developer [made it closed source](https://github.com/Autumn-27/Autumn-27#readme) in October and stopped updating it. By then, [other developers had copies](https://www.ic3.gov/csa/2026/261113.pdf). The most popular copy has the 58,000 stars and is still being updated.

## How the agents work together

ARTEX uses the planner-worker pattern. A planner agent splits the goal into tasks, and each worker takes one, writes its findings to [a shared knowledge graph](https://www.microsoft.com/en-us/security/blog/2026/11/25/what-defenders-need-to-know-artex-agentic-ai-framework-threat-actors-abuse/), and shuts down. Every change to the graph [wakes the planner](https://github.com/BaaRai/ARTEX#the-engine-loop), which decides what to try next.

<figure>
<artex-run>This figure needs JavaScript. It plays an example attack, with the agents' trace next to the knowledge graph they build.</artex-run>
<figcaption>The planner, the workers, and the knowledge graph they share.</figcaption>
</figure>

The workers run in parallel, so ARTEX can [try many ways into many targets at once](https://www.crowdstrike.com/en-us/blog/new-details-vapor-panda-global-artex-campaign/), and each worker can build on what the others found. The loop keeps going until the agents reach the goal or run out of new things to try.

## How much does the human operator do?

Not much. In most attacks, the operator only sets the goal and checks on progress. [Check Point Research](https://research.checkpoint.com/2026/hacking-on-autopilot-inside-artex-cybercrime-campaigns/) saw this in the databases of ten ARTEX servers that had been left exposed, which included the prompts that the operators had typed.

CrowdStrike recovered the prompts from [a China-linked campaign against about 290 organizations](https://www.crowdstrike.com/en-us/blog/new-details-vapor-panda-global-artex-campaign/), which it believes one person ran. In the evening, the operator would paste in a list of domains and a goal: "get a webshell, get domain host access, get domain admin." The next morning, they would ask, "any latest progress?" On the fastest tasks, the agents were running code on a victim's systems within 6 to 16 hours, so by morning they could already be in.

## How the attacker got into Parking.sg

[Parking.sg's incident report](https://opengovsg.substack.com/p/parkingsg-security-incident-how-did) names ARTEX as the tool used in the attack, which started at 12:11 p.m. on December 12 with a scan of the app's APIs. An alert went off half an hour later, but every request to a protected endpoint had been rejected, so the on-call engineer closed the alert as routine internet scanning. By 7:47 p.m., the attacker was logged in.

The attacker got in through a login method that nobody used. Staff accounts on Parking.sg's private portal are created by hand, but Auth0 also had passwordless email login enabled, with sign-ups open. The login page didn't show it, so a penetration test in January had missed it too.

The attacker's new account could read the parking records because of broken access control. Until November 2025, the API only accepted keys that the team gave out by hand, so anyone with a key was already authorized. When Parking.sg replaced the keys with short-lived tokens, the authorization checks had to be added to each endpoint, and six endpoints never got one. The endpoint that lists parking sessions returned every agency's records and left the filtering to the portal's front end.

The team had a chance to catch this in November 2026, when a code scan found another endpoint with no authorization check. They fixed that endpoint but didn't look for others like it.

![Two paths side by side. Staff accounts are created by hand and log in with a password, while the attacker registers an account and logs in with passwordless email. Auth0 gives both a valid JWT, and the API checks nothing else. The portal shows staff one agency's records, and curl gets the attacker every agency's](/images/artex-singapore-data-breaches/attack-path.webp "The attacker's route to the parking records, next to the normal staff login.")

By about 8 p.m., the attacker had downloaded that day's records from every agency. The alerts only tracked error rates, so the team didn't notice the downloads until some of the attacker's other requests failed.

## What this means for defenders

The same tools that attackers use to find vulnerabilities can help developers find them first.

In November, a month before the attack, the team behind Parking.sg tried AI penetration testing tools on five of their products. They now plan to run those tools regularly on everything they build, and [ARTEX will be one of them](https://opengovsg.substack.com/p/parkingsg-security-incident-how-did).

## Where to go next

If you use Auth0 or anything like it, Parking.sg's [incident report](https://opengovsg.substack.com/p/parkingsg-security-incident-how-did) is worth reading in full. To look for ARTEX in your own logs, start with [Microsoft's guide](https://www.microsoft.com/en-us/security/blog/2026/11/25/what-defenders-need-to-know-artex-agentic-ai-framework-threat-actors-abuse/), which lists the user agents and traffic patterns to search for.

<script type="module" src="/embeds/artex-singapore-data-breaches.js"></script>

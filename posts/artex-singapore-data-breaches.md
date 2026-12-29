---
title: "ARTEX: The Agentic Hacking Framework Used in Singapore's Data Breaches"
description: How a multi-agent framework plans and runs an attack, and what one incident report teaches about API authorization.
date: 2026-12-30
author: hdbcat
topics: AI agents, Privacy, Security
cover: /images/artex-singapore-data-breaches/cover.png
coverAlt: An ID badge with a robot's portrait and a yellow car
---

By December 1, 2026, customers of restaurants in Singapore were getting [WhatsApp messages that quoted their real orders](https://www.channelnewsasia.com/singapore/atlas-kitchen-cyberattack-data-compromised-khao-jett-barbecue-epikebabs-6642301). Jett Barbecue's customers were told to pay a €200 deposit or lose their order. The details had been taken from [Atlas Kitchen](https://www.channelnewsasia.com/singapore/atlas-kitchen-cybersecurity-breach-data-6694886), the platform those restaurants use to take orders.

Atlas Kitchen wasn't alone. Here are five of the breaches made public in Singapore that month:

| Organization                                                                                                                 | Data accessed                                          | Affected                     |
| ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | ---------------------------- |
| [Atlas Kitchen](https://www.channelnewsasia.com/singapore/atlas-kitchen-cybersecurity-breach-data-6694886) (restaurants)     | Order records                                          | About 340,000 diners         |
| [Changi Airport](https://www.channelnewsasia.com/singapore/changi-airport-cybersecurity-data-passport-6688226) (travel)      | Booking and passport details                           | About 1.7 million passengers |
| [NHG Health](https://www.channelnewsasia.com/singapore/nhg-cybersecurity-incident-personal-data-synpaxe-6735791) (hospitals) | Contact details, ID numbers, and chronic disease codes | About 1.1 million people     |
| [Singapore Pools](https://www.channelnewsasia.com/singapore/singapore-pools-cybersecurity-data-leak-6741356) (lottery)       | Names, ID numbers, and home addresses                  | About 494,000 customers      |
| [Parking.sg](https://opengovsg.substack.com/p/parkingsg-security-incident-how-did) (parking)                                 | Where and when cars parked                             | About 38,700 vehicles        |

**On December 27, [Singapore's police and Cyber Security Agency](https://www.police.gov.sg/media-hub/news/2026/12/20261227_joint_advisory_by_the_singapore_police_force_spf_and_the_cyber_security_agency_of_singapore_csa_on_investigations_into_the_cyberattacks_in_singapore_including_the_use_of_agentic_offensive_frameworks_such_as_artex) said their investigations had found that criminals behind the recent breaches used agentic offensive frameworks, particularly [ARTEX](https://www.microsoft.com/en-us/security/blog/2026/11/25/what-defenders-need-to-know-artex-agentic-ai-framework-threat-actors-abuse/).**

These frameworks use AI agents to plan and carry out attacks. In Singapore, they exploited what the police called "fundamental security weaknesses": exposed credentials, misconfigured systems, and poorly secured web apps and APIs. The [team behind Parking.sg](https://opengovsg.substack.com/p/parkingsg-security-incident-how-did) named ARTEX as the framework used in its breach. Ong Ye Kung, Singapore's health minister, said NHG may have been hit by "[yet another opportunistic attack using AI tools](https://www.channelnewsasia.com/singapore/nhg-cybersecurity-incident-personal-data-synpaxe-6735791)."

## What is ARTEX?

[ARTEX](https://github.com/BaaRai/ARTEX) is an open-source, multi-agent framework for penetration testing, with about 58,000 stars on GitHub. You give it a web app and a goal, such as reading records that only staff should see, and its LLM agents plan and carry out the attack. They drive Chromium with Playwright, inspect the HTTP traffic, and write and run their own scripts in a shell.

A developer called Autumn-27 [published ARTEX on GitHub](https://www.microsoft.com/en-us/security/blog/2026/11/25/what-defenders-need-to-know-artex-agentic-ai-framework-threat-actors-abuse/) in July 2026, then [took it down in October](https://github.com/Autumn-27/Autumn-27#readme) after it was used in attacks. By then, [other developers had their own copies](https://www.ic3.gov/csa/2026/261113.pdf). The most popular one, [BaaRai/ARTEX](https://github.com/BaaRai/ARTEX), is still being updated. [Both criminals and state-backed groups](https://www.microsoft.com/en-us/security/blog/2026/12/21/meeting-the-pace-of-ai-powered-attacks-new-agentic-defenses-against-artex/) use ARTEX today.

## How the agents work together

ARTEX works like a small team with a shared notebook. A planner agent breaks the goal into small tasks, and worker agents each pick one up. When a worker finishes, it writes what it found into the notebook, which is [a knowledge graph](https://www.microsoft.com/en-us/security/blog/2026/11/25/what-defenders-need-to-know-artex-agentic-ai-framework-threat-actors-abuse/) of everything the team has learned about the target. The planner reads the update and decides what to try next. This is known as the planner-worker pattern.

Workers come and go, but their work stays. A new worker can [look up the commands that earlier ones ran](https://www.crowdstrike.com/en-us/blog/new-details-vapor-panda-global-artex-campaign/) and pick up where they left off. Once a vulnerability is confirmed, a reporter agent writes it up with the steps to reproduce it.

## How much does the human operator do?

Very little. [Check Point Research](https://research.checkpoint.com/2026/hacking-on-autopilot-inside-artex-cybercrime-campaigns/) found ten ARTEX servers that exposed their entire databases, including the operators' prompts. In most of the attacks recorded there, the operator set a goal and left the agents to it.

CrowdStrike recovered the prompts from [a China-linked campaign against about 290 organizations](https://www.crowdstrike.com/en-us/blog/new-details-vapor-panda-global-artex-campaign/). In the evening, the operator pasted in a list of domains and the level of access they wanted. The next morning they asked, "any latest progress?" CrowdStrike believes one person ran the whole campaign, with roughly 200 prompts for 9,068 agent sessions.

## How the attackers got in

At Atlas Kitchen, the intruder used credentials to the platform, and the company [hired an outside firm](https://www.channelnewsasia.com/singapore/atlas-kitchen-cybersecurity-breach-data-6694886) to investigate how they were obtained. At NHG, someone got in through a patient feedback app [three times in August and September](https://www.channelnewsasia.com/singapore/nhg-cybersecurity-incident-personal-data-synpaxe-6735791). The breach was detected on December 22.

Parking.sg published [a detailed incident report](https://opengovsg.substack.com/p/parkingsg-security-incident-how-did), so it's the easiest one to learn from. The attacker needed two bugs.

The first let anyone create an account. Parking.sg has a private portal for government staff, and the team creates every staff account by hand. But its login service, Auth0, also had a second way to log in switched on: a code sent by email. Nobody used it and the login page didn't show it, but it still worked, and it let anyone sign up.

The second let any account see everything. The portal showed staff only their own agency's records, but that filter ran in the browser. The API behind it sent back every agency's records to anyone who was logged in. This is called broken access control: the API checked that you were logged in, but not what you were allowed to see.

So the attacker signed up, asked the API for parking records, and got that day's records for every agency.

## Why the bugs were hard to notice

A penetration test in January missed the second login method, because the login page didn't show it. In November, a code scan found the access control bug on a different endpoint. The team fixed that endpoint but didn't check the others.

The alerts didn't catch the downloads either. They watched for errors, and a successful download isn't an error. What gave the attacker away was a burst of failed requests.

If you run an API, there are two lessons here. When you find a missing authorization check, search every other endpoint for the same bug. And deny by default, which is the change Parking.sg is making, so an endpoint you forgot about is closed instead of open.

## Where to go next

The [Parking.sg incident report](https://opengovsg.substack.com/p/parkingsg-security-incident-how-did) has the full timeline and the three assumptions that let both bugs through. To check your own systems for ARTEX, read [Microsoft's guide](https://www.microsoft.com/en-us/security/blog/2026/11/25/what-defenders-need-to-know-artex-agentic-ai-framework-threat-actors-abuse/), which covers the traces it leaves and how to search for them.

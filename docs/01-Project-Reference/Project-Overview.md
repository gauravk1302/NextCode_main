# NextCode V1 - Project Overview

> Curated by project owner. Development version; deployment not yet completed.

## What the project currently does

NextCode V1 is a browser-based coding workspace. The reviewed [GitHub main source](https://github.com/gauravk1302/NextCode_main/tree/main) includes Google sign-in, project management, a file explorer, Monaco editing, an HTML preview, AI chat, a PTY terminal, and Razorpay checkout and credit-purchase code.

The code includes client and server paths for these functions. [[Features]] tracks the scope of source verification, integration discrepancies, and end-to-end checks that remain pending.

## Current architecture

The React/Vite browser app sends credentialed HTTP requests to an Express gateway. The gateway reads Redis sessions for protected routes and proxies requests to Auth, Project, File, AI, Payment, and Terminal. The browser also connects directly to a configured Socket.IO endpoint for interactive terminal traffic.

Auth verifies Google sign-in through Firebase Admin and manages users and credits. Project and File Service own project and file records in MongoDB. The AI Service uses LangGraph and OpenRouter, calls Auth to deduct credits, and works with project files through File Service. Terminal Service runs a PTY in a local workspace and synchronizes supported file changes through File Service. Payment Service uses Razorpay and calls Auth to add credits.

## Links to reference notes
- [[Architecture]]
- [[Folder-Structure]]
- [[Backend-Services]]
- [[Frontend]]
- [[Features]]
- [[Infrastructure]]
- [[Service-Communication]]
- [[00-Project-Map#Frontend Modules|Frontend Modules]]
- [[00-Project-Map#Workflows|Workflows]]

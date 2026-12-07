
# NextCode V1 - Project Knowledge Map

> Status: V1 - Under Development
> Deployment: Not yet deployed
> Owner-maintained project reference

## Project Overview

NextCode is an AI-powered code editor built
using React, Node.js and backend services.

## Main Documentation

**Start here.** Open [[Architecture]] for system boundaries and request flows, [[Backend-Services]] for route prefixes and direct dependencies, and [[Features]] for what the source establishes and what still needs a runtime check.

- [[01-Project-Reference/Project-Overview|Project Overview]]
- [[01-Project-Reference/Architecture|System Architecture]]
- [[01-Project-Reference/Folder-Structure|Folder Structure]]
- [[01-Project-Reference/Features|Features]]

## Backend

- [[01-Project-Reference/Backend-Services|Backend Services]]


## Backend Services

- [[Backend/API-Gateway|API Gateway]]
- [[Backend/AI-Service|AI Service]]
- [[Backend/Auth-Service|Authentication]]
- [[Backend/File-Service|File Service]]
- [[Backend/Project-Service|Project Service]]
- [[Backend/Payment-Service|Payment Service]]
- [[Backend/Terminal-Service|Terminal Service]]

## Integrations

- [[Integrations/LangGraph|LangGraph]]
- [[Integrations/MongoDB|MongoDB]]
- [[Integrations/Redis|Redis]]
- [[Integrations/Firebase|Firebase]]
- [[Integrations/Razorpay|Razorpay]]
- [[Integrations/SocketIO|Socket.IO]]


### Backend Architecture

- API Gateway
- AI Service
- Auth Service
- File Service
- Project Service
- Payment Service
- Terminal Service

## Frontend

- [[01-Project-Reference/Frontend|Frontend Architecture]]

## Frontend Modules

- [[01-Project-Reference/Frontend-Modules/Monaco-Editor|Monaco Editor]]
- [[01-Project-Reference/Frontend-Modules/AI-Chat|AI Chat]]
- [[01-Project-Reference/Frontend-Modules/File-Explorer|File Explorer]]
- [[01-Project-Reference/Frontend-Modules/Terminal-UI|Terminal UI]]
- [[01-Project-Reference/Frontend-Modules/Authentication-Routing|Authentication and Routing]]
- [[01-Project-Reference/Frontend-Modules/Redux-State|Redux State]]
- [[01-Project-Reference/Frontend-Modules/Preview-System|Preview System]]
- [[01-Project-Reference/Frontend-Modules/Dashboard-Projects|Dashboard Projects]]

## Workflows

- [[01-Project-Reference/Workflows/Authentication-Session-Flow|Authentication and Session]]
- [[01-Project-Reference/Workflows/AI-Agent-Execution-Flow|AI Agent Execution]]
- [[01-Project-Reference/Workflows/File-Management-Flow|File Management]]
- [[01-Project-Reference/Workflows/Terminal-File-Sync-Flow|Terminal File Sync]]
- [[01-Project-Reference/Workflows/Payment-Credits-Flow|Payment and Credits]]
- [[01-Project-Reference/Workflows/Service-Communication|Service Communication]]

## Infrastructure

- [[01-Project-Reference/Infrastructure|Infrastructure and startup]]

## AI Reading Rules

1. Start with AI_CONTEXT.md.
2. Read this Project Map.
3. Follow only task-relevant linked documents.
4. Verify implementation against source code.
5. Never read Development History by default.
6. Do not assume unverified features are working.

## Documentation Ownership

Project Reference is curated by the project owner.

Updates must be reviewed before publication.

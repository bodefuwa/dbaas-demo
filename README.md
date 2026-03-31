# OpenShift DBaaS Demo Project

**Platform:** Red Hat OpenShift 4.18  
**Databases:** PostgreSQL · MySQL/MariaDB  
**GitOps:** ArgoCD  
**Developer Portal:** Red Hat Developer Hub (Backstage)

---

## What This Demo Shows

This project demonstrates **Database-as-a-Service (DBaaS)** on OpenShift — where developers request a database through the Developer Hub catalog, and a fully configured, production-ready database instance is provisioned automatically via GitOps without touching infrastructure.

### The Developer Experience

1. Developer opens Red Hat Developer Hub
2. Selects **"Provision Database"** from the Software Catalog
3. Fills out a short form (app name, DB type, size)
4. ArgoCD detects the new manifest and provisions the database
5. Connection secrets are injected automatically into the app namespace
6. Developer ships code — not infrastructure tickets

---

## Repository Layout

```
dbaas-demo/
├── argocd/
│   ├── app-of-apps.yaml           # Root ArgoCD Application (bootstraps everything)
│   ├── postgres-instance.yaml     # ArgoCD Application for PostgreSQL
│   └── mysql-instance.yaml        # ArgoCD Application for MySQL
│
├── developer-hub/
│   └── template/
│       ├── template.yaml          # Backstage Software Template definition
│       └── skeleton/              # Files rendered and committed on form submit
│           ├── namespace.yaml
│           ├── postgres-claim.yaml
│           └── mysql-claim.yaml
│
├── app/
│   ├── postgres/                  # Sample Node.js app — PostgreSQL connection
│   │   ├── deployment.yaml
│   │   ├── service.yaml
│   │   └── app.js
│   └── mysql/                     # Sample Node.js app — MySQL connection
│       ├── deployment.yaml
│       ├── service.yaml
│       └── app.js
│
└── docs/
    └── demo-script.md             # Presenter walkthrough guide
```

---

## Prerequisites

- OpenShift 4.18 cluster with cluster-admin access
- ArgoCD (OpenShift GitOps Operator) installed
- Red Hat Developer Hub installed
- [OpenShift Database Access operator](https://access.redhat.com/documentation/en-us/red_hat_openshift_database_access) **or** Crunchy Data PGO / MySQL Operator installed

---

## Quick Start

```bash
# 1. Fork this repo and update the repoURL fields in argocd/
# 2. Bootstrap ArgoCD with the app-of-apps
oc apply -f argocd/app-of-apps.yaml

# 3. Register the Developer Hub template
#    In Developer Hub → Catalog → Register Existing Component
#    URL: <your-repo>/developer-hub/template/template.yaml

# 4. Use the template to provision a database
#    Developer Hub → Create → "Provision DBaaS Instance"
```

---

## Key Concepts for Stakeholders

| Concept | What It Means |
|---|---|
| **DBaaS** | Developers get databases on demand — no DBA ticket required |
| **GitOps** | All database config lives in Git; ArgoCD keeps the cluster in sync |
| **Software Template** | A self-service form in the Developer Hub portal that generates the correct YAML |
| **Secret Injection** | DB credentials are automatically placed in the app namespace as a Kubernetes Secret |
| **Day 2 Operations** | Backups, monitoring, and scaling are handled by the database operator — not the developer |

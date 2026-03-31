# DBaaS on OpenShift — Demo Script

**Audience:** Executive / Decision-Maker  
**Duration:** 20–25 minutes  
**Platform:** OpenShift 4.18 · ArgoCD · Red Hat Developer Hub

---

## Before You Start — Setup Checklist

Run these before the client arrives:

- [ ] ArgoCD UI open and logged in — [https://openshift-gitops-server.apps.your-cluster/](https://openshift-gitops-server.apps.your-cluster/)
- [ ] Developer Hub UI open — [https://backstage.apps.your-cluster/](https://backstage.apps.your-cluster/)
- [ ] OpenShift Console open — [https://console.apps.your-cluster/](https://console.apps.your-cluster/)
- [ ] Terminal open with `oc` logged in as cluster-admin
- [ ] Both demo apps confirmed healthy: `curl https://demo-app-postgres.apps.your-cluster/health`
- [ ] ArgoCD shows all Applications in **Synced / Healthy** state
- [ ] Have the GitOps repository open in a browser tab

---

## Opening Talking Points (2 minutes)

> "Today I want to show you what a modern database experience looks like on OpenShift.
> Traditionally, when a developer needs a database, they open a ticket, wait for DBA review,
> wait for provisioning, and then manually configure their connection. That process takes
> days — sometimes weeks.
>
> What we've built here compresses that to under five minutes, with full governance,
> security, and auditability built in. Let me show you."

---

## Scene 1 — The Developer Experience (8 minutes)

**What to show:** Developer Hub → Submit form → Git PR created automatically

### Steps

1. Open **Developer Hub** in the browser.

2. Click **Create** in the left nav, then find the **"Provision a Database (DBaaS)"** template.

   > "This is what a developer sees. Not a ticket system. Not Slack messages to a DBA.
   > A self-service form in the same portal where they manage all their services."

3. Fill in the form live:
   - Application Name: `client-demo-app`
   - Database Type: **PostgreSQL 15**
   - Size: **Small (dev/test)**
   - Owner Team: `platform-team`
   - Enable Backups: **checked**

4. Click **Next**, pick the GitOps repository, then click **Create**.

5. The template opens a **Pull Request** in Git automatically.

   > "Notice what just happened. The developer filled out a form and the system opened
   > a pull request with the exact YAML needed to provision the database. No human
   > wrote that configuration. The developer never touched a YAML file."

6. Show the PR in GitHub/GitLab. Point out:
   - The namespace manifest
   - The PostgreSQL cluster definition
   - The automated PR description with the request details

   > "A team lead or platform engineer reviews and merges this. That's the governance
   > checkpoint. It lives in Git, so there's a full audit trail of every database
   > that has ever been provisioned."

---

## Scene 2 — GitOps Automation (5 minutes)

**What to show:** Merge the PR → ArgoCD syncs → Database appears on the cluster

### Steps

1. Merge the pull request (or show it already merged for a pre-baked demo).

2. Switch to **ArgoCD**. Within ~30 seconds a new Application card appears.

   > "ArgoCD is constantly watching the Git repository. The moment that PR was merged,
   > it detected the new configuration and began reconciling the cluster to match."

3. Click into the new Application. Show the resource tree:
   - Namespace
   - PostgreSQL Cluster
   - Pods spinning up
   - PersistentVolumeClaims

4. Wait for all resources to go **green (Healthy / Synced)**.

   > "That's a fully operational, 3-node PostgreSQL cluster with automated failover.
   > The developer didn't configure any of that. The operator handled it."

5. Show the **Secret** in the OpenShift Console:

   ```bash
   oc get secret client-demo-app-db-credentials -n client-demo-app -o jsonpath='{.data}' | base64 -d
   ```

   > "The connection credentials — host, port, username, password — were automatically
   > injected into the application's namespace as a Kubernetes Secret. The app picks
   > them up as environment variables. The developer never sees the password in plain text."

---

## Scene 3 — Live Application (5 minutes)

**What to show:** The pre-deployed demo apps reading live data from their databases

### Steps

1. Open the PostgreSQL demo app in the browser:

   ```
   https://demo-app-postgres.apps.your-cluster/demo
   ```

   Show the JSON response with live product data from the database.

   > "This is a real application reading real data from the database that was just
   > provisioned. The only configuration the developer wrote was referencing the
   > secret name in their Deployment manifest."

2. Open the health endpoint:

   ```
   https://demo-app-postgres.apps.your-cluster/health
   ```

   Show: `{ "status": "ok", "db": "connected", "type": "postgresql" }`

3. Optionally show the MySQL demo app for comparison:

   ```
   https://demo-app-mysql.apps.your-cluster/demo
   ```

   > "The developer experience is identical regardless of which database engine
   > they chose. Same form, same secret pattern, same result."

---

## Scene 4 — Day 2 Operations (3 minutes)

**What to show:** What the platform does automatically after provisioning

Point to these in the OpenShift Console or ArgoCD:

- **PodMonitor** — metrics are automatically scraped by the OpenShift user workload monitoring stack
- **PersistentVolumeClaims** — storage is provisioned, managed, and expandable without developer involvement
- **Replica topology** — 3 pods visible; explain that failover is automatic

> "Once the database is running, the developer doesn't manage it. The operator handles
> failover, storage management, and metrics collection. Your DBA team sets the policy
> once — replication factor, backup schedule, resource limits — and every database
> provisioned through this template inherits those standards automatically."

---

## Closing Talking Points (2 minutes)

> "What you've seen today is the combination of three things working together:
>
> - **OpenShift** provides the platform and the database operators that handle the
>   heavy lifting of running databases in production
>
> - **Red Hat Developer Hub** gives developers a single portal for self-service provisioning,
>   so they're never blocked waiting for infrastructure
>
> - **ArgoCD** ensures everything in that portal is backed by Git — which means you have
>   auditability, repeatability, and the ability to roll back any change
>
> The result is that your developers ship features faster, your platform team scales
> their operations without growing headcount, and your security and compliance teams
> have a complete audit trail of every database in the environment."

---

## Anticipated Questions

**Q: Who approves the database requests?**  
A: The PR approval flow is configurable — it can require one reviewer, a team approval,
or even bypass review for non-production sizes. The policy lives in the Git repository.

**Q: What happens if a database goes down?**  
A: The CNPG and MySQL operators both run multi-instance clusters. If the primary fails,
a standby is automatically promoted. OpenShift's pod scheduling ensures replicas are
spread across different nodes.

**Q: Can we use our existing storage?**  
A: Yes. The `storageClass` field in the provisioning template maps to any StorageClass
on the cluster — ODF, Portworx, NetApp, or whatever your environment uses.

**Q: Is this locked into Red Hat?**  
A: The database operators (CloudNativePG, MySQL Operator) are open-source projects
independent of Red Hat. The patterns used here — Kubernetes operators, GitOps, Backstage
templates — are industry standards, not proprietary lock-in.

**Q: How do we handle production vs. non-production?**  
A: The template's `dbSize` parameter maps to different resource profiles. You can
also configure separate ArgoCD Projects and RBAC policies per environment.

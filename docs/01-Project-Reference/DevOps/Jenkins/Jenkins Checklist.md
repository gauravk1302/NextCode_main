# Jenkins Checklist

## 1. Start from the verified Docker build

- [x] Local prerequisite verified in [[Temporary Docker Checklist]]. Compose built eight NextCode images and all eight application containers were Up.
- [x] The laptop checks returned no matching Jenkins container or Windows service.
- [ ] Start the Jenkins controller in Docker with a persistent home volume and open its local dashboard.
- [ ] Choose the Jenkins build agent and confirm it can check out the repository and run Docker builds.

## 2. First CI pipeline — Gateway

- [ ] Create a plain-text `Jenkinsfile` in the NextCode repository root. Use the existing Gateway Dockerfile and backend build context from [[Docker Service Setup Flow]].
- [ ] Configure a Jenkins Pipeline job to read that file. Run the first build manually.
- [ ] Verify the checkout and Gateway build stages in the console output. Confirm that Docker produced the expected image and that a build error marks the job failed.

## 3. Extend CI after the Gateway build passes

- [ ] Add the remaining images using their existing Dockerfiles. Verify that the build works on a fresh checkout without relying on the laptop’s runtime .env files.
- [ ] Add the project checks selected for CI and confirm their results appear in Jenkins.
- [ ] Choose a GitHub trigger and verify that one intended event starts one Jenkins build.

## 4. Later work

- [ ] GitHub Actions learning exercise: implement the same Gateway build independently in `.github/workflows/` and compare results.
- [ ] Before adding CD, choose a deployment target and approval process.

## Where the files belong

| File | Role |
| --- | --- |
| `Jenkinsfile` | Jenkins pipeline stages in the application repository. A stage can call Docker or Compose. |
| `backend/compose.gateway.yml` | Local application services, build contexts, ports and network. |
| `.github/workflows/*.yml` | Workflows run by GitHub Actions. |
| Kubernetes manifests such as `deployment.yaml` and `service.yaml` | Describe workloads and networking in a Kubernetes cluster. If Kubernetes is selected later, a Jenkins deployment stage can apply these files. |

Jenkins setup steps and verified results belong in this DevOps/Jenkins section. Docker build details stay in [[Docker Service Setup Flow]].

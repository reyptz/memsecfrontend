# Demandes backend pour le dashboard Vigil

Destinataire : équipe backend (`Audit-et-evaluation-des-applications-Web`).
Contexte : le dashboard est intégré au backend **tel qu'il est**, sans aucune modification côté backend. Il n'utilise que `GET /health`, `GET /api/reports/latest` et `POST /webhook/github` (signé HMAC). Tout ce qui suit a été constaté en conditions réelles (audits de `octocat/Hello-World` et `Fantasidibe/DegrevementAnalyse`, logs du 29/11/2026).

Les demandes sont classées par priorité. Pour chacune : **constat**, **impact**, **proposition** (contrat d'API indicatif, à ajuster librement tant qu'il reste documenté).

---

## P0 — Bloquant ou faux résultat

### 1. Identifiant du modèle LLM invalide
- **Constat** : `remediation/remediator.py` → `DEFAULT_MODEL = "claude-sonnet-5"`. Ce n'est pas un identifiant de modèle Anthropic valide (les identifiants actuels sont de la forme `claude-sonnet-5-5`, `claude-opus-5-5`, `claude-haiku-5-5`). Dans les logs, l'API répond aussi `401 invalid x-api-key` : la clé `ANTHROPIC_API_KEY` du `.env` est invalide ou révoquée.
- **Impact** : aucune remédiation IA n'est jamais produite.
- **Proposition** : modèle lu depuis l'environnement (`ANTHROPIC_MODEL`, défaut `claude-sonnet-5-5`), clé valide, et un test de démarrage qui signale une clé invalide dans `/health` (voir n°9).

### 2. Remédiation en échec marquée « generated »
- **Constat** : quand l'appel LLM échoue, `FALLBACK_REMEDIATION` (`explanation: "Erreur API LLM"`, diff `--- a/error`) est enregistré avec `status: "generated"`, et le log affiche « 21 succès, 0 échec ».
- **Impact** : un faux correctif apparaît comme réel. Le dashboard contourne le problème en reconnaissant le texte de repli, ce qui est fragile.
- **Proposition** : `status: "failed"` avec `error: "<raison>"` et sans `remediation` (ou `remediation: null`). Compter correctement succès et échecs.

### 3. Score attribué alors que l'analyse n'a pas eu lieu (Semgrep « ok » sans Docker)
- **Constat** : Docker éteint → étape `static` = `ok`, 0 finding. Avec Docker lancé → `timeout` après 300 s (premier pull de l'image ?).
- **Constat réel (29/11, commit `b1c5405` de DegrevementAnalyse, audité deux fois)** : 1er audit → 21 findings, score 0 ; 2e audit du même commit → **0 finding, score 100, risque « Faible »**. Au 2e audit, Semgrep a dépassé son délai, Bandit était absent et `npm audit` a échoué avec une erreur vide (`{'summary': '', 'detail': ''}`). Aucun moteur n'a abouti, mais un score parfait a été attribué.
- **Impact** : un score de 100 peut signifier « rien n'a été analysé ». Le dashboard signale maintenant la couverture partielle et marque le score « non significatif », mais c'est au backend de ne pas produire un score trompeur.
- **Proposition** : `failed` (avec `error`) si Docker ou l'image sont indisponibles. Si les moteurs principaux échouent, renvoyer `status: "incomplete"` avec `global_score: null` (ou un champ `coverage: {completed, total, missing: [...]}`) au lieu d'un score. Pré-télécharger l'image Semgrep au démarrage ou au build. Rendre le délai configurable (`SEMGREP_SCAN_TIMEOUT` existe : documenter la valeur conseillée). Journaliser la vraie cause de l'échec de `npm audit` (l'erreur actuelle est vide).

### 4. Dépendances manquantes dans `requirements.txt`
- **Constat** : `bandit` et `pip-audit` sont appelés en CLI mais absents de `requirements.txt`. Log : « Outil CLI 'bandit' introuvable dans PATH ». Le `.venv` du dépôt est vide.
- **Proposition** : ajouter `bandit` et `pip-audit` (versions figées), et documenter l'installation (`python -m venv .venv && pip install -r requirements.txt`) ainsi que les prérequis (Docker, Node pour `npm audit`).

### 5. `GET /api/reports/latest` sans authentification
- **Constat** : n'importe qui atteignant le backend lit le dernier rapport (vulnérabilités, chemins, dépôt).
- **Proposition** : exiger une authentification service-à-service pour toutes les routes de lecture. Par exemple `Authorization: Bearer <DASHBOARD_API_TOKEN>`, ou réutiliser HMAC (`X-Signature-256` sur `method + path + timestamp`). Le dashboard l'ajoutera immédiatement.

---

## P1 — Nécessaire pour une plateforme multi-dépôts / multi-comptes

### 6. Déclenchement asynchrone des audits
- **Constat** : `POST /webhook/github` est synchrone ; un audit dure de 1 à 30 minutes et plus. Le `fetch` de Node coupe à 5 minutes (contourné côté dashboard avec `node:http`). Une connexion perdue = un résultat perdu pour l'appelant.
- **Proposition** :
  - `POST /api/audits` `{repo_url, commit_sha, parent_sha}` → `202 {audit_id, status: "queued"}`
  - `GET /api/audits/{audit_id}` → `{status: queued|running|succeeded|failed, steps: {...en cours...}, error?, report_id?}`
  - Idéalement un flux de progression : `GET /api/audits/{id}/events` (Server-Sent Events) avec un événement par étape. Le dashboard affichera la progression en direct (aujourd'hui : seulement un chronomètre).

### 7. Historique et accès par rapport
- **Constat** : seul « le dernier rapport, tous dépôts confondus » est exposé. L'index unique sur `commit_sha` écrase un audit précédent du même commit, et deux équipes qui auditent le même commit entrent en collision.
- **Proposition** :
  - `GET /api/reports?repo_url=…&limit=20&cursor=…` → liste légère `{report_id, repo_url, commit_sha, global_score, risk_level, total_findings, created_at}`
  - `GET /api/reports/{report_id}` → rapport complet
  - un `report_id` unique par audit (au lieu de l'unicité sur `commit_sha`), avec `created_at` renvoyé aussi dans la réponse du webhook / de l'audit.
  - Aujourd'hui le dashboard conserve lui-même les rapports renvoyés par le webhook ; avec ces routes, il n'aurait plus besoin de les copier.

### 8. Notion de propriétaire (tenant)
- **Proposition** : accepter un `tenant_id` / `owner_id` opaque fourni par le dashboard (en-tête signé) et filtrer les lectures dessus. Le dashboard gère déjà les comptes (MongoDB, collections `dashboard_*`).

### 9. `/health` enrichi (état des moteurs)
- **Proposition** : `GET /health/engines` →
  ```json
  {"docker": "ok", "semgrep_image": "present", "bandit": "missing", "pip_audit": "ok",
   "npm": "ok", "zap_target": "not_configured", "ml_model": "ok (v1.0.0)", "llm": "invalid_key", "mongo": "ok"}
  ```
  Le dashboard affichera une page « État de la plateforme », et préviendra avant de lancer un scan qui serait incomplet.

### 10. Webhook compatible GitHub natif
- **Constat** : le payload attendu est un JSON maison `{repo_url, commit_sha}`. Un vrai webhook GitHub `push` envoie `repository.clone_url`, `after`, `before`, avec l'en-tête `X-GitHub-Event`.
- **Proposition** : accepter aussi le format GitHub `push` (mapper `after` → `commit_sha` et `before` → `parent_sha`, ignorer les autres événements).

---

## P2 — Qualité des données (rendrait le dashboard nettement plus utile)

### 11. Tactique MITRE et mapping plus fin
- **Constat** : `mitre_tactic` n'existe pas dans `owasp_mitre_mapping.yaml` (toujours « non classée »), et 705 CWE sur 776 pointent vers `T1190`.
- **Proposition** : ajouter `mitre_tactic` (ou une liste) par entrée, et affiner les techniques (par exemple CWE-78 → T1059, CWE-22 → T1083, CWE-798 → T1552.001). Aujourd'hui le dashboard dérive la tactique depuis la technique.

### 12. Findings de dépendances exploitables
- **Constat** : un finding `npm audit` porte la ligne de `package-lock.json` et un titre `1242604 (follow-redirects 1.16.0 - 1.16.1)`.
- **Proposition** : champs structurés `package`, `installed_version`, `fixed_version`, `cve_ids[]`, `ghsa_id`, `cvss_score`, `epss` (si disponible), `references[]`. Le dashboard affichera « mettre à jour X vers Y » et triera par CVSS/EPSS.

### 13. Contexte de code et preuves
- **Proposition** :
  - SAST : `snippet` (environ 5 lignes autour de la ligne, secrets masqués) ;
  - DAST : `evidence` (requête/réponse tronquées et masquées, paramètre, URL).
  - Le panneau de détail du dashboard est prêt à les afficher.

### 14. Statut de triage persistant
- **Proposition** : `PATCH /api/findings/{finding_id}` `{state: "open"|"accepted_risk"|"false_positive"|"fixed", comment, by}`, conservé d'un audit à l'autre via un identifiant de finding stable (`id` v2). C'est indispensable pour les analystes : marquer un faux positif une fois pour toutes.

### 15. Remédiation IA : dédoublonner et limiter
- **Constat** : 21 appels LLM pour 21 findings, dont 5 identiques (CWE-400 sur `package-lock.json:1536`).
- **Proposition** : regrouper par (CWE, fichier, ligne) ou par paquet, plafonner (`LLM_MAX_REMEDIATIONS`), mettre en cache par empreinte de finding, et sauter les findings de dépendances (la correction est une montée de version, pas un diff).

### 16. Hygiène de la réponse API
- `summary_path` expose un chemin absolu du serveur : à retirer de la réponse (le dashboard le filtre déjà).
- `owner_id` est apparu dans d'anciens documents : ne pas renvoyer de champs internes.
- Messages d'erreur `503` : ne jamais inclure l'URI MongoDB (`MongoConnectionError` la contient ; le dashboard la masque déjà).
- `risk_level` en français (« Critique ») : ajouter un code stable (`risk_code: "critical"|"high"|"moderate"|"low"`) en plus du libellé.
- Libellés de priorité ML (`haute_priorité`…) et `detection_status` (« détectée statiquement ») : mêmes demandes, avec un code stable en anglais à côté du libellé.

### 17. Dépôts privés
- **Proposition** : jeton de clonage par dépôt (ou GitHub App), passé de manière sûre (jamais dans `repo_url` stocké), avec `ALLOWED_REPO_HOSTS` documenté.

---

## Ce que le dashboard fait déjà en attendant (pour information)
- Comptes, sessions, dépôts et historique des scans dans MongoDB (collections `dashboard_*`, jamais `audit_reports`).
- Déclenchement via le webhook signé (`WEBHOOK_HMAC_SECRET` identique des deux côtés) et résolution du commit par `git ls-remote` (liste d'hôtes autorisés).
- Récupération du rapport si la réponse du webhook est perdue (lecture de `/api/reports/latest`, même dépôt et même commit).
- Lecture des schémas 1.0 et 2.0, détection des remédiations de repli, masquage des secrets et des chemins serveur.

## Configuration requise aujourd'hui côté backend (`.env`)
```
WEBHOOK_HMAC_SECRET=<même valeur que le dashboard>
ANTHROPIC_API_KEY=<clé valide>
ZAP_CONTROLLED_TARGET_URL=<URL de l'application à scanner en DAST, optionnel>
ALLOWED_REPO_HOSTS=github.com,gitlab.com,bitbucket.org
```

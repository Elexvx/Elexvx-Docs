---
title: Permission Catalog
description: Default role permissions, dependencies, and access scopes.
---

# Permission Catalog

Generated from `role-permissions.json` by `python3 scripts/generate-api-reference.py`. The role column shows default policy; the Owner can adjust permissions for other roles. The effective policy is returned by `GET /api/v1/auth/permissions`. Domain services also enforce resource ownership and fixed Owner constraints.

| Group | Permission code | Name | Default roles | Dependency |
| --- | --- | --- | --- | --- |
| Library | `library.view` | View all books and book details | OWNER, ADMIN, MEMBER | — |
| Library | `library.query` | Query the book catalog | OWNER, ADMIN, MEMBER | library.view |
| Library | `library.download` | Download original book files | OWNER, ADMIN, MEMBER | library.view |
| Library | `library.overview` | View reading overview | OWNER, ADMIN, MEMBER | library.view |
| Library | `library.upload` | Upload books | OWNER, ADMIN | library.view |
| Library | `library.edit` | Edit catalog entries, covers, and public visibility | OWNER, ADMIN | library.view |
| Library | `library.organize` | Manage book categories | OWNER, ADMIN | library.view |
| Library | `library.files` | Rename files and write changes back | OWNER, ADMIN | library.view |
| Library | `library.trash` | Move books to the recycle bin | OWNER, ADMIN | library.view |
| Reader | `reader.read` | Read books and save personal progress | OWNER, ADMIN, MEMBER | library.view |
| Reader | `reader.annotate` | Create and delete personal book annotations and bookmarks | OWNER, ADMIN, MEMBER | reader.read |
| Knowledge Graph | `knowledge.view` | View a book knowledge graph | OWNER, ADMIN, MEMBER | library.view |
| Knowledge Graph | `knowledge.generate` | Analyze book contents | OWNER, ADMIN | knowledge.view |
| Library Walkthrough | `virtual.view` | Access the library walkthrough | OWNER, ADMIN, MEMBER | library.view |
| Saved Articles | `articles.view` | View and read saved articles | OWNER, ADMIN, MEMBER | — |
| Saved Articles | `articles.edit` | Fetch, create, edit, and delete articles | OWNER, ADMIN | articles.view |
| Saved Articles | `articles.collections.edit` | Manage your own collections and article organization | OWNER, ADMIN, MEMBER | articles.collections.view |
| Booklists | `booklists.view` | View booklists | OWNER, ADMIN, MEMBER | library.view |
| Booklists | `booklists.edit` | Manage your own booklists and their entries | OWNER, ADMIN, MEMBER | booklists.view |
| Reading Notes | `notes.view` | View your own annotations, reviews, and essays | OWNER, ADMIN, MEMBER | — |
| Reading Notes | `notes.edit` | Write and edit your own reviews and essays | OWNER, ADMIN, MEMBER | notes.posts.view |
| Vault | `vault.use` | Use your personal encrypted vault | OWNER, ADMIN, MEMBER | — |
| Vault | `vault.read` | Read encrypted objects in your personal vault | OWNER, ADMIN, MEMBER | vault.use |
| Vault | `vault.upload` | Import and upload your personal encrypted objects | OWNER, ADMIN, MEMBER | vault.use |
| Vault | `vault.delete` | Delete your own encrypted vault objects | OWNER, ADMIN, MEMBER | vault.use |
| Library Roots | `settings.roots.view` | Access library roots | OWNER, ADMIN | — |
| Library Roots | `settings.roots.edit` | Scan and manage library roots | OWNER, ADMIN | settings.roots.view |
| File Tasks | `settings.operations.view` | Access file tasks | OWNER, ADMIN | — |
| Recycle Bin | `settings.recycle.view` | Access the recycle bin | OWNER, ADMIN | — |
| Recycle Bin | `settings.recycle.restore` | Restore books | OWNER, ADMIN | settings.recycle.view |
| Recycle Bin | `settings.recycle.purge` | Permanently purge files | OWNER | settings.recycle.view |
| User Management | `settings.users.view` | Access the user list | OWNER, ADMIN | — |
| User Management | `settings.users.create` | Create member accounts | OWNER, ADMIN | settings.users.view |
| User Management | `settings.users.manage` | Disable members, reset credentials, and revoke sessions | OWNER, ADMIN | settings.users.view |
| Active Sessions | `settings.sessions.view` | Access active sessions | OWNER, ADMIN | — |
| Active Sessions | `settings.sessions.revoke` | Revoke members’ active sessions | OWNER, ADMIN | settings.sessions.view |
| Login Logs | `settings.logs.view` | Access login logs | OWNER, ADMIN | — |
| Security | `settings.security.view` | Access security settings | OWNER, ADMIN | — |
| Security | `settings.security.edit` | Change registration, password, and session policies | OWNER | settings.security.view |
| Reader Fonts | `settings.fonts.view` | Access reader font management | OWNER, ADMIN | — |
| Reader Fonts | `settings.fonts.edit` | Upload and manage reader fonts | OWNER, ADMIN | settings.fonts.view |
| AI Services | `settings.ai.view` | Access AI service settings | OWNER, ADMIN | — |
| AI Services | `settings.ai.edit` | Change AI service settings | OWNER, ADMIN | settings.ai.view |
| Site Settings | `settings.site.view` | Access site settings | OWNER | — |
| Site Settings | `settings.site.edit` | Change site settings | OWNER | settings.site.view |
| Mail Service | `settings.mail.view` | Access mail service settings | OWNER | — |
| Mail Service | `settings.mail.edit` | Change SMTP settings and send a test email | OWNER | settings.mail.view |
| Role Permissions | `roles.manage` | Configure role permissions and change user roles | OWNER | — |
| Library | `library.details.view` | Access book details | OWNER, ADMIN, MEMBER | — |
| Library | `library.search.view` | Search the book catalog | OWNER, ADMIN, MEMBER | — |
| Booklists | `booklists.details.view` | Access book entry details | OWNER, ADMIN, MEMBER | — |
| Saved Articles | `articles.read` | Read articles | OWNER, ADMIN, MEMBER | — |
| Saved Articles | `articles.annotate` | Create and delete personal article annotations and bookmarks | OWNER, ADMIN, MEMBER | articles.read |
| Saved Articles | `articles.collections.view` | View collections | OWNER, ADMIN, MEMBER | — |
| Saved Articles | `articles.collections.details.view` | View collection details | OWNER, ADMIN, MEMBER | — |
| Reading Notes | `notes.books.view` | View book notes | OWNER, ADMIN, MEMBER | — |
| Reading Notes | `notes.articles.view` | View article notes | OWNER, ADMIN, MEMBER | — |
| Reading Notes | `notes.posts.view` | View reading posts | OWNER, ADMIN, MEMBER | — |
| AI Services | `settings.metadata.view` | Access metadata provider settings | OWNER, ADMIN | — |
| AI Services | `settings.metadata.edit` | Change metadata provider settings | OWNER, ADMIN | settings.metadata.view |

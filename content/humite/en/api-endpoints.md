---
title: API Endpoints Reference (221 OpenAPI Operations)
description: Complete catalog of all 221 HTTP operations across 175 paths and 19 OpenAPI 3.1 tags in Humite v1.0.0 (015539f), generated directly from docs/openapi/humite-api.yaml.
---

Generated directly from the authoritative [`humite-api.yaml`](/humite-assets/openapi/humite-api.yaml) contract in **`elexvx/Humite` `v1.0.0` (`015539f`)**, this reference indexes all **221 OpenAPI operations across 175 HTTP paths and 19 domain tags** (plus `SpaForwardController` handling 39 client SPA GET routes).

## Authentication, Sessions, Recovery & 2FA (`Auth` · 39)

| # | Method | Path | Summary (`operationId`) |
| --- | --- | --- | --- |
| 1 | `GET` | `/auth/csrf` | getCsrf (`getCsrf`) |
| 2 | `POST` | `/auth/login` | login (`login`) |
| 3 | `POST` | `/auth/login/two-factor/cancel` | 取消当前待验证登录会话并清除会话状态 (`cancelLoginTwoFactor`) |
| 4 | `POST` | `/auth/login/two-factor/confirm` | 验证 6 位动态验证码完成首次绑定并完成登录 (`confirmLoginTwoFactorEnrollment`) |
| 5 | `POST` | `/auth/login/two-factor/enrollment` | 为尚未绑定身份验证器的待验证登录会话生成 TOTP 绑定二维码资料 (`beginLoginTwoFactorEnrollment`) |
| 6 | `POST` | `/auth/login/two-factor/verify` | 使用动态验证码或一次性备用验证码完成待验证登录会话并建立已认证会话 (`verifyLoginTwoFactor`) |
| 7 | `POST` | `/auth/logout` | logout (`logout`) |
| 8 | `PUT` | `/auth/password` | changePassword (`changePassword`) |
| 9 | `GET` | `/auth/password-policy` | getPasswordPolicy (`getPasswordPolicy`) |
| 10 | `GET` | `/auth/permissions` | getEffectivePermissions (`getEffectivePermissions`) |
| 11 | `PUT` | `/auth/preferences` | 更新当前登录用户的个人语言偏好 (`updatePreferences`) |
| 12 | `PUT` | `/auth/profile` | 修改当前账户用户名和显示名称 (`updateAuthProfile`) |
| 13 | `GET` | `/auth/recovery-email` | getRecoveryEmail (`getRecoveryEmail`) |
| 14 | `POST` | `/auth/recovery-email` | bindRecoveryEmail (`bindRecoveryEmail`) |
| 15 | `GET` | `/auth/recovery/options` | 查询当前实例可用的找回密码方式（邮件服务或双因素认证） (`getRecoveryOptions`) |
| 16 | `POST` | `/auth/recovery/request` | requestPasswordReset (`requestPasswordReset`) |
| 17 | `POST` | `/auth/recovery/reset` | resetPasswordByEmail (`resetPasswordByEmail`) |
| 18 | `POST` | `/auth/recovery/two-factor/reset` | 在未启用邮件服务或账户未绑定恢复邮箱时通过双因素认证重置密码并撤销全部旧会话 (`resetPasswordByTwoFactor`) |
| 19 | `POST` | `/auth/recovery/verify` | verifyRecoveryEmail (`verifyRecoveryEmail`) |
| 20 | `POST` | `/auth/register` | registerMember (`registerMember`) |
| 21 | `GET` | `/auth/registration-status` | getRegistrationStatus (`getRegistrationStatus`) |
| 22 | `GET` | `/auth/session` | getSession (`getSession`) |
| 23 | `GET` | `/auth/session-status` | getSessionStatus (`getSessionStatus`) |
| 24 | `POST` | `/auth/setup` | setupOwner (`setupOwner`) |
| 25 | `GET` | `/auth/setup-status` | getSetupStatus (`getSetupStatus`) |
| 26 | `POST` | `/auth/two-factor/confirm` | 验证 6 位动态验证码并完成绑定，生成 10 条一次性备用验证码 (`confirmTwoFactorEnrollment`) |
| 27 | `POST` | `/auth/two-factor/enrollment` | 验证当前登录密码，获取 10 分钟有效的 TOTP 二维码资料（所有已激活账户均可绑定） (`beginTwoFactorEnrollment`) |
| 28 | `POST` | `/auth/two-factor/lock` | 撤销当前会话的加密书库访问授权，不退出普通登录 (`lockTwoFactor`) |
| 29 | `POST` | `/auth/two-factor/renew` | 为仍已验证的可见阅读会话续期，不能恢复已锁定或已到期的授权 (`renewTwoFactor`) |
| 30 | `POST` | `/auth/two-factor/reset` | 同时验证登录密码与动态验证码或备用验证码后解除旧绑定，要求重新绑定并使所有旧授权失效 (`resetTwoFactor`) |
| 31 | `GET` | `/auth/two-factor/status` | 当前用户身份验证器绑定状态、登录二次验证开关与本会话的加密书库授权状态 (`getTwoFactorStatus`) |
| 32 | `POST` | `/auth/two-factor/verify` | 使用动态验证码或一次性备用验证码验证，授予当前会话 5 分钟加密书库访问权限 (`verifyTwoFactor`) |
| 33 | `GET` | `/mail/settings` | getMailSettings (`getMailSettings`) |
| 34 | `PUT` | `/mail/settings` | saveMailSettings (`saveMailSettings`) |
| 35 | `POST` | `/mail/test` | sendTestMail (`sendTestMail`) |
| 36 | `GET` | `/role-permissions` | getRolePermissionPolicy (`getRolePermissionPolicy`) |
| 37 | `PUT` | `/role-permissions` | updateRolePermissionPolicy (`updateRolePermissionPolicy`) |
| 38 | `GET` | `/role-permissions/definitions` | listRolePermissionDefinitions (`listRolePermissionDefinitions`) |
| 39 | `PUT` | `/users/password-policy` | savePasswordPolicy (`savePasswordPolicy`) |
## Users, Role Permissions & Security Audit (`Users` · 17)

| # | Method | Path | Summary (`operationId`) |
| --- | --- | --- | --- |
| 40 | `GET` | `/users` | listUsers (`listUsers`) |
| 41 | `POST` | `/users` | createUser (`createUser`) |
| 42 | `GET` | `/users/active-sessions` | listActiveSessions (`listActiveSessions`) |
| 43 | `GET` | `/users/login-logs` | listLoginLogs (`listLoginLogs`) |
| 44 | `GET` | `/users/login-two-factor-policy` | 查看登录二次验证开关及服务器 2FA 密钥配置状态 (`getLoginTwoFactorPolicy`) |
| 45 | `PUT` | `/users/login-two-factor-policy` | 站点所有者开启或关闭登录二次验证开关 (`saveLoginTwoFactorPolicy`) |
| 46 | `GET` | `/users/security-settings` | getSecuritySettings (`getSecuritySettings`) |
| 47 | `PUT` | `/users/security-settings` | updateSecuritySettings (`updateSecuritySettings`) |
| 48 | `GET` | `/users/session-policy` | getSessionPolicy (`getSessionPolicy`) |
| 49 | `PUT` | `/users/session-policy` | updateSessionPolicy (`updateSessionPolicy`) |
| 50 | `GET` | `/users/vault-policy` | 查看加密书库开关及 2FA 服务配置状态 (`getVaultPolicy`) |
| 51 | `PUT` | `/users/vault-policy` | 站点所有者配置加密书库开关，关闭或重新启用均使旧 2FA 授权失效 (`saveVaultPolicy`) |
| 52 | `DELETE` | `/users/{id}` | 删除受管用户并撤销其活跃会话（禁止删除 OWNER 或自身账户） (`deleteUser`) |
| 53 | `PATCH` | `/users/{id}/role` | changeUserRole (`changeUserRole`) |
| 54 | `POST` | `/users/{id}/sessions/revoke` | revokeUserSessions (`revokeUserSessions`) |
| 55 | `PATCH` | `/users/{id}/status` | toggleUserStatus (`toggleUserStatus`) |
| 56 | `POST` | `/users/{id}/temporary-password` | resetTemporaryPassword (`resetTemporaryPassword`) |
## Catalog Holdings, Metadata, Discover & Terms (`Catalog` · 16)

| # | Method | Path | Summary (`operationId`) |
| --- | --- | --- | --- |
| 57 | `GET` | `/books` | listBooks (`listBooks`) |
| 58 | `GET` | `/books/revision` | getCatalogRevision (`getCatalogRevision`) |
| 59 | `GET` | `/books/{id}` | getBook (`getBook`) |
| 60 | `GET` | `/books/{id}/bibliography-source` | getBookBibliographySource (`getBookBibliographySource`) |
| 61 | `GET` | `/books/{id}/cover` | getBookCover (`getBookCover`) |
| 62 | `PUT` | `/books/{id}/cover` | replaceBookCover (`replaceBookCover`) |
| 63 | `DELETE` | `/books/{id}/cover` | restoreBookCover (`restoreBookCover`) |
| 64 | `GET` | `/books/{id}/metadata` | getBookMetadata (`getBookMetadata`) |
| 65 | `PATCH` | `/books/{id}/metadata` | updateBookMetadata (`updateBookMetadata`) |
| 66 | `PATCH` | `/books/{id}/status` | updateBookStatus (`updateBookStatus`) |
| 67 | `GET` | `/discover/recommendations` | 获取按当前读者可见范围整理的发现专题推荐 (`listDiscoverRecommendations`) |
| 68 | `POST` | `/discover/recommendations/ai` | 在用户显式授权后触发 AI 智能专题策划 (`generateAiDiscoverRecommendations`) |
| 69 | `GET` | `/discover/recommendations/{shelfId}` | getDiscoverRecommendationShelf (`getDiscoverRecommendationShelf`) |
| 70 | `GET` | `/metadata-terms` | searchMetadataTerms (`searchMetadataTerms`) |
| 71 | `POST` | `/metadata-terms` | createMetadataTerm (`createMetadataTerm`) |
| 72 | `POST` | `/metadata-terms/ensure` | ensureMetadataTerms (`ensureMetadataTerms`) |
## Public Display Catalog & Guest Access (`Display catalog` · 13)

| # | Method | Path | Summary (`operationId`) |
| --- | --- | --- | --- |
| 73 | `GET` | `/display-books` | listDisplayBooks (`listDisplayBooks`) |
| 74 | `POST` | `/display-books` | addDisplayBook (`addDisplayBook`) |
| 75 | `PUT` | `/display-books/order` | reorderDisplayBooks (`reorderDisplayBooks`) |
| 76 | `GET` | `/display-books/{id}` | getDisplayBook (`getDisplayBook`) |
| 77 | `DELETE` | `/display-books/{id}` | removeDisplayBook (`removeDisplayBook`) |
| 78 | `GET` | `/display-books/{id}/bibliography-source` | getDisplayBookBibliographySource (`getDisplayBookBibliographySource`) |
| 79 | `GET` | `/display-books/{id}/content` | streamDisplayBook (`streamDisplayBook`) |
| 80 | `GET` | `/display-books/{id}/cover` | getDisplayBookCover (`getDisplayBookCover`) |
| 81 | `GET` | `/display-books/{id}/download` | downloadDisplayBook (`downloadDisplayBook`) |
| 82 | `GET` | `/display-books/{id}/excerpt` | getDisplayBookExcerpt (`getDisplayBookExcerpt`) |
| 83 | `GET` | `/display-books/{id}/metadata` | getDisplayBookMetadata (`getDisplayBookMetadata`) |
| 84 | `GET` | `/display-books/{id}/pages/{index}` | getDisplayBookComicPage (`getDisplayBookComicPage`) |
| 85 | `GET` | `/display-books/{id}/readable-text` | getDisplayBookReadableText (`getDisplayBookReadableText`) |
## Categories & Book Categorization (`Categories` · 9)

| # | Method | Path | Summary (`operationId`) |
| --- | --- | --- | --- |
| 86 | `GET` | `/books/{id}/categories` | listBookCategories (`listBookCategories`) |
| 87 | `PUT` | `/books/{id}/categories` | replaceBookCategories (`replaceBookCategories`) |
| 88 | `GET` | `/categories` | listCategories (`listCategories`) |
| 89 | `POST` | `/categories` | createCategory (`createCategory`) |
| 90 | `PUT` | `/categories/order` | reorderCategories (`reorderCategories`) |
| 91 | `GET` | `/categories/{id}` | getCategory (`getCategory`) |
| 92 | `PATCH` | `/categories/{id}` | updateCategory (`updateCategory`) |
| 93 | `DELETE` | `/categories/{id}` | deleteCategory (`deleteCategory`) |
| 94 | `GET` | `/categories/{id}/books` | listCategoryBooks (`listCategoryBooks`) |
## Streaming Book Uploads, Precheck & Enrichment (`Book uploads` · 17)

| # | Method | Path | Summary (`operationId`) |
| --- | --- | --- | --- |
| 95 | `GET` | `/book-uploads` | listBookUploads (`listBookUploads`) |
| 96 | `POST` | `/book-uploads` | createBookUpload (`createBookUpload`) |
| 97 | `GET` | `/book-uploads/limits` | getBookUploadLimits (`getBookUploadLimits`) |
| 98 | `POST` | `/book-uploads/precheck` | precheckBookUpload (`precheckBookUpload`) |
| 99 | `GET` | `/book-uploads/{id}` | getBookUpload (`getBookUpload`) |
| 100 | `DELETE` | `/book-uploads/{id}` | cancelBookUpload (`cancelBookUpload`) |
| 101 | `POST` | `/book-uploads/{id}/ai-match` | aiMatchBookUpload (`aiMatchBookUpload`) |
| 102 | `POST` | `/book-uploads/{id}/commit` | commitBookUpload (`commitBookUpload`) |
| 103 | `PUT` | `/book-uploads/{id}/content` | uploadBookContent (`uploadBookContent`) |
| 104 | `GET` | `/book-uploads/{id}/cover` | getBookUploadCover (`getBookUploadCover`) |
| 105 | `PUT` | `/book-uploads/{id}/cover` | uploadBookCover (`uploadBookCover`) |
| 106 | `POST` | `/book-uploads/{id}/cover-selection` | selectBookUploadCover (`selectBookUploadCover`) |
| 107 | `POST` | `/book-uploads/{id}/enrich` | enrichBookUpload (`enrichBookUpload`) |
| 108 | `POST` | `/book-uploads/{id}/match` | matchBookUpload (`matchBookUpload`) |
| 109 | `PATCH` | `/book-uploads/{id}/metadata` | updateBookUploadMetadata (`updateBookUploadMetadata`) |
| 110 | `GET` | `/metadata-providers` | getMetadataProviderSettings (`getMetadataProviderSettings`) |
| 111 | `PUT` | `/metadata-providers` | updateMetadataProviderSettings (`updateMetadataProviderSettings`) |
## Library Roots, Batch Transfer, File Ops & Recycle Bin (`File operations` · 20)

| # | Method | Path | Summary (`operationId`) |
| --- | --- | --- | --- |
| 112 | `POST` | `/file-operations` | executeFileOperation (`executeFileOperation`) |
| 113 | `GET` | `/file-operations/book-files/{bookFileId}/versions` | listFileVersions (`listFileVersions`) |
| 114 | `POST` | `/file-operations/preview` | previewFileOperation (`previewFileOperation`) |
| 115 | `POST` | `/file-operations/versions/{versionId}/restore` | restoreFileVersion (`restoreFileVersion`) |
| 116 | `POST` | `/file-operations/versions/{versionId}/restore/preview` | previewFileVersionRestore (`previewFileVersionRestore`) |
| 117 | `GET` | `/file-operations/{id}` | getFileOperation (`getFileOperation`) |
| 118 | `GET` | `/file-task-history` | listFileTaskHistory (`listFileTaskHistory`) |
| 119 | `GET` | `/library-roots` | listLibraryRoots (`listLibraryRoots`) |
| 120 | `POST` | `/library-roots` | createLibraryRoot (`createLibraryRoot`) |
| 121 | `POST` | `/library-roots/check` | checkLibraryRoots (`checkLibraryRoots`) |
| 122 | `GET` | `/library-roots/content-storage` | listContentStorage (`listContentStorage`) |
| 123 | `POST` | `/library-roots/preview` | previewLibraryRoot (`previewLibraryRoot`) |
| 124 | `GET` | `/library-transfer/export` | exportLibraryArchive (`exportLibraryArchive`) |
| 125 | `POST` | `/library-transfer/import` | importLibraryArchive (`importLibraryArchive`) |
| 126 | `GET` | `/library-transfer/jobs` | listLibraryTransferJobs (`listLibraryTransferJobs`) |
| 127 | `POST` | `/library-transfer/scan` | 触发受控书库目录扫描（跨进程通过 PostgreSQL 会话级咨询锁协调互斥） (`triggerLibraryScan`) |
| 128 | `GET` | `/library-transfer/summary` | getLibraryTransferSummary (`getLibraryTransferSummary`) |
| 129 | `GET` | `/recycle-bin` | listRecycleBin (`listRecycleBin`) |
| 130 | `DELETE` | `/recycle-bin/{id}` | purgeRecycleEntry (`purgeRecycleEntry`) |
| 131 | `POST` | `/recycle-bin/{id}/restore` | restoreRecycleEntry (`restoreRecycleEntry`) |
## Online Reading Stream, Positions, Excerpts & Overview (`Reading` · 9)

| # | Method | Path | Summary (`operationId`) |
| --- | --- | --- | --- |
| 132 | `GET` | `/books/{id}/content` | streamBook (`streamBook`) |
| 133 | `GET` | `/books/{id}/download` | downloadBook (`downloadBook`) |
| 134 | `GET` | `/books/{id}/excerpt` | getBookExcerpt (`getBookExcerpt`) |
| 135 | `GET` | `/books/{id}/pages/{index}` | getBookComicPage (`getBookComicPage`) |
| 136 | `GET` | `/books/{id}/position` | getReadingPosition (`getReadingPosition`) |
| 137 | `PUT` | `/books/{id}/position` | saveReadingPosition (`saveReadingPosition`) |
| 138 | `GET` | `/books/{id}/readable-text` | getBookReadableText (`getBookReadableText`) |
| 139 | `POST` | `/books/{id}/reading-time` | addReadingTime (`addReadingTime`) |
| 140 | `GET` | `/reading-overview` | getReadingOverview (`getReadingOverview`) |
## Custom Reader Fonts (`Reader fonts` · 5)

| # | Method | Path | Summary (`operationId`) |
| --- | --- | --- | --- |
| 141 | `GET` | `/reader-fonts` | listReaderFonts (`listReaderFonts`) |
| 142 | `POST` | `/reader-fonts` | createReaderFont (`createReaderFont`) |
| 143 | `PATCH` | `/reader-fonts/{id}` | updateReaderFontStatus (`updateReaderFontStatus`) |
| 144 | `GET` | `/reader-fonts/{id}/content` | getReaderFontContent (`getReaderFontContent`) |
| 145 | `PUT` | `/reader-fonts/{id}/content` | uploadReaderFontContent (`uploadReaderFontContent`) |
## Annotations & Multi-Format Export (`Annotations` · 7)

| # | Method | Path | Summary (`operationId`) |
| --- | --- | --- | --- |
| 146 | `GET` | `/annotations` | listAnnotations (`listAnnotations`) |
| 147 | `POST` | `/annotations` | createAnnotation (`createAnnotation`) |
| 148 | `GET` | `/annotations/books` | listAnnotationBooks (`listAnnotationBooks`) |
| 149 | `GET` | `/annotations/books/{bookId}/export/{format}` | exportBookAnnotations (`exportBookAnnotations`) |
| 150 | `GET` | `/annotations/feed` | 单次批量返回当前用户的书籍批注汇总与批注条目，消除前端 N+1 请求 (`getAnnotationFeed`) |
| 151 | `DELETE` | `/annotations/{id}` | deleteAnnotation (`deleteAnnotation`) |
| 152 | `GET` | `/articles/notes` | 当前用户的文章笔记，独立于图书批注和加密书库 (`listArticleNotes`) |
## Markdown Reading Essays (`Reading posts` · 4)

| # | Method | Path | Summary (`operationId`) |
| --- | --- | --- | --- |
| 153 | `GET` | `/reading-posts` | listMyReadingPosts (`listMyReadingPosts`) |
| 154 | `POST` | `/reading-posts` | createReadingPost (`createReadingPost`) |
| 155 | `GET` | `/reading-posts/{kind}/{id}` | getReadingPost (`getReadingPost`) |
| 156 | `PUT` | `/reading-posts/{kind}/{id}` | updateReadingPost (`updateReadingPost`) |
## Curated Booklists (`Booklists` · 9)

| # | Method | Path | Summary (`operationId`) |
| --- | --- | --- | --- |
| 157 | `GET` | `/booklists` | listBooklists (`listBooklists`) |
| 158 | `POST` | `/booklists` | createBooklist (`createBooklist`) |
| 159 | `GET` | `/booklists/{id}` | getBooklist (`getBooklist`) |
| 160 | `PATCH` | `/booklists/{id}` | updateBooklist (`updateBooklist`) |
| 161 | `DELETE` | `/booklists/{id}` | deleteBooklist (`deleteBooklist`) |
| 162 | `GET` | `/booklists/{id}/books` | listBooklistBooks (`listBooklistBooks`) |
| 163 | `POST` | `/booklists/{id}/books` | addBooklistBooks (`addBooklistBooks`) |
| 164 | `DELETE` | `/booklists/{id}/books/{bookId}` | removeBooklistBook (`removeBooklistBook`) |
| 165 | `PUT` | `/booklists/{id}/order` | reorderBooklistBooks (`reorderBooklistBooks`) |
## Knowledge Graph & Evidence Drafts (`Knowledge` · 3)

| # | Method | Path | Summary (`operationId`) |
| --- | --- | --- | --- |
| 166 | `GET` | `/knowledge` | listKnowledgeGraph (`listKnowledgeGraph`) |
| 167 | `GET` | `/knowledge/books/{bookId}` | getBookKnowledgeDraft (`getBookKnowledgeDraft`) |
| 168 | `POST` | `/knowledge/books/{bookId}/generate` | generateBookKnowledge (`generateBookKnowledge`) |
## Clipped Web Articles & Reading State (`Articles` · 15)

| # | Method | Path | Summary (`operationId`) |
| --- | --- | --- | --- |
| 169 | `GET` | `/articles` | listArticles (`listArticles`) |
| 170 | `POST` | `/articles` | createArticle (`createArticle`) |
| 171 | `GET` | `/articles/assets/{id}` | getArticleAsset (`getArticleAsset`) |
| 172 | `POST` | `/articles/batch-import` | batchImportArticles (`batchImportArticles`) |
| 173 | `POST` | `/articles/batch-import-stream` | batchImportArticlesStream (`batchImportArticlesStream`) |
| 174 | `POST` | `/articles/fetch` | fetchArticle (`fetchArticle`) |
| 175 | `POST` | `/articles/fetch-stream` | fetchArticleStream (`fetchArticleStream`) |
| 176 | `GET` | `/articles/knowledge` | listArticleKnowledge (`listArticleKnowledge`) |
| 177 | `POST` | `/articles/prepare` | prepareArticleHtml (`prepareArticleHtml`) |
| 178 | `GET` | `/articles/{id}` | getArticle (`getArticle`) |
| 179 | `PUT` | `/articles/{id}` | updateArticle (`updateArticle`) |
| 180 | `DELETE` | `/articles/{id}` | deleteArticle (`deleteArticle`) |
| 181 | `POST` | `/articles/{id}/knowledge` | generateArticleKnowledge (`generateArticleKnowledge`) |
| 182 | `GET` | `/articles/{id}/reading` | getArticleReadingState (`getArticleReadingState`) |
| 183 | `PUT` | `/articles/{id}/reading` | updateArticleReadingState (`updateArticleReadingState`) |
## Article Collections (`ArticleCollections` · 8)

| # | Method | Path | Summary (`operationId`) |
| --- | --- | --- | --- |
| 184 | `GET` | `/article-collections` | 查询当前用户拥有或可见的文章合集，不开放匿名读取 (`listArticleCollections`) |
| 185 | `POST` | `/article-collections` | createArticleCollection (`createArticleCollection`) |
| 186 | `GET` | `/article-collections/{id}` | getArticleCollection (`getArticleCollection`) |
| 187 | `PUT` | `/article-collections/{id}` | updateArticleCollection (`updateArticleCollection`) |
| 188 | `DELETE` | `/article-collections/{id}` | 仅删除合集和成员关系，保留原文章与阅读记录 (`deleteArticleCollection`) |
| 189 | `POST` | `/article-collections/{id}/articles` | addArticleCollectionArticles (`addArticleCollectionArticles`) |
| 190 | `DELETE` | `/article-collections/{id}/articles/{articleId}` | removeArticleCollectionArticle (`removeArticleCollectionArticle`) |
| 191 | `PUT` | `/article-collections/{id}/order` | reorderArticleCollection (`reorderArticleCollection`) |
## Encrypted Vault Objects & Ciphertext Chunks (`Vault` · 10)

| # | Method | Path | Summary (`operationId`) |
| --- | --- | --- | --- |
| 192 | `GET` | `/vault/config` | getVaultConfig (`getVaultConfig`) |
| 193 | `PUT` | `/vault/config` | updateVaultConfig (`updateVaultConfig`) |
| 194 | `POST` | `/vault/key/migrate` | 已通过 2FA 的旧浏览器迁移原内容密钥，验证已有密文，不改动文件及阅读记录 (`migrateVaultKey`) |
| 195 | `POST` | `/vault/key/open` | 当前用户通过会话绑定的 2FA 后领取内容密钥，空旧库可原子升级 (`openVaultKey`) |
| 196 | `GET` | `/vault/objects` | listVaultObjects (`listVaultObjects`) |
| 197 | `POST` | `/vault/objects/{id}` | createVaultObject (`createVaultObject`) |
| 198 | `DELETE` | `/vault/objects/{id}` | deleteVaultObject (`deleteVaultObject`) |
| 199 | `GET` | `/vault/objects/{id}/chunks/{index}` | downloadVaultChunk (`downloadVaultChunk`) |
| 200 | `PUT` | `/vault/objects/{id}/chunks/{index}` | uploadVaultChunk (`uploadVaultChunk`) |
| 201 | `PUT` | `/vault/objects/{id}/state` | updateVaultObjectState (`updateVaultObjectState`) |
## AI Provider Settings & Smart Cataloging (`AI` · 8)

| # | Method | Path | Summary (`operationId`) |
| --- | --- | --- | --- |
| 202 | `POST` | `/ai/assistance` | requestAiAssistance (`requestAiAssistance`) |
| 203 | `POST` | `/ai/book-suggestions` | suggestBookContent (`suggestBookContent`) |
| 204 | `POST` | `/ai/models` | listAiProviderModels (`listAiProviderModels`) |
| 205 | `GET` | `/ai/providers` | listAiProviders (`listAiProviders`) |
| 206 | `GET` | `/ai/settings` | getAiSettings (`getAiSettings`) |
| 207 | `PUT` | `/ai/settings` | updateAiSettings (`updateAiSettings`) |
| 208 | `GET` | `/ai/status` | getAiAvailability (`getAiAvailability`) |
| 209 | `POST` | `/ai/test` | testAiConnection (`testAiConnection`) |
## Site Branding, SMTP Mail & Runtime Advanced Settings (`Site settings` · 6)

| # | Method | Path | Summary (`operationId`) |
| --- | --- | --- | --- |
| 210 | `GET` | `/advanced-settings` | getAdvancedSettings (`getAdvancedSettings`) |
| 211 | `PUT` | `/advanced-settings` | updateAdvancedSettings (`updateAdvancedSettings`) |
| 212 | `GET` | `/robots.txt` | getRobotsTxt (`getRobotsTxt`) |
| 213 | `GET` | `/site-settings` | getSiteSettings (`getSiteSettings`) |
| 214 | `PUT` | `/site-settings` | updateSiteSettings (`updateSiteSettings`) |
| 215 | `GET` | `/site-settings/robots.txt` | getSiteSettingsRobotsTxt (`getSiteSettingsRobotsTxt`) |
## System Updates & Self-Update Jobs (`System updates` · 6)

| # | Method | Path | Summary (`operationId`) |
| --- | --- | --- | --- |
| 216 | `POST` | `/system-updates/check` | checkSystemUpdates (`checkSystemUpdates`) |
| 217 | `POST` | `/system-updates/dismiss` | dismissSystemUpdate (`dismissSystemUpdate`) |
| 218 | `PUT` | `/system-updates/settings` | updateSystemUpdateSettings (`updateSystemUpdateSettings`) |
| 219 | `GET` | `/system-updates/status` | getSystemUpdateStatus (`getSystemUpdateStatus`) |
| 220 | `POST` | `/system-updates/upgrade` | triggerSystemUpgrade (`triggerSystemUpgrade`) |
| 221 | `GET` | `/system-updates/upgrade/current` | getCurrentSystemUpgrade (`getCurrentSystemUpgrade`) |

Next, see how Humite authorizes every page and endpoint across the four household roles: [RBAC Permissions Matrix (64 Codes)](permissions.md).

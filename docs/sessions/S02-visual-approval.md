# S02 — Aceite das referências visuais

## Referência inicial

Em 03/12/2026, o responsável aprovou expressamente a promoção das 36 imagens apresentadas nos painéis do Design Lab e do Acervo. O aceite cobre ENG-001.9 e as imagens da matriz inicial do Playwright.

A referência da aplicação é a S01-CV homologada em `00daed1625f3f4e68409a2ea7d28463b7b6c9a8b`. As imagens representam os viewports 390 × 844, 768 × 1024 e 1440 × 900, as paletas Concentus, Alto e OSSA, e os modos claro e escuro. Foram capturadas com Chromium Headless Shell 159.0.8154.6 do Playwright 1.65.2.

O commit `35891818fadb047f2280b9b1b1ea6c536d8c977a` preserva as imagens e o manifesto da referência inicial. [Manifesto histórico](https://github.com/KogaKleins/Concentus/blob/35891818fadb047f2280b9b1b1ea6c536d8c977a/engineering/visual-snapshots.sha256)

## Referência vigente no Docker

Em 03/12/2026, o responsável aprovou expressamente as 36 candidatas Docker correspondentes às capturas da execução `47227320663`. O commit `a074a2ba1d095df5a56db12f6e0a9e0750c31e5a` contém exatamente os bytes dos PNGs publicados pelo CI. As duas capturas locais no mesmo contêiner foram idênticas às imagens do CI. [Execução de origem](https://github.com/KogaKleins/Concentus/actions/runs/47227320663) · [Artefato com as capturas](https://github.com/KogaKleins/Concentus/actions/runs/47227320663/artifacts/15783368692)

A substituição adota a rasterização da imagem oficial do Playwright fixada em `engineering/playwright.Dockerfile`. As diferenças de ambiente apareceram principalmente nos contornos dos glifos. O Design System da S01-CV, a matriz de cenários e `maxDiffPixels: 0` foram preservados. Na contraprova, uma alteração de renderização na fixture descartável produziu diff e trace.

Confira os hashes vigentes a partir da raiz com `sha256sum --check engineering/visual-snapshots.sha256`. O pacote comparativo e as evidências da contraprova ficam em `artifacts/s02/`. [Manifesto vigente](../../engineering/visual-snapshots.sha256)

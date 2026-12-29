FROM mcr.microsoft.com/devcontainers/javascript-node:24-bookworm
USER root
RUN apt-get update && apt-get install -y --no-install-recommends python3 jq chromium fonts-noto-cjk curl build-essential pkg-config libssl-dev libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev libxdo-dev \
    && rm -rf /var/lib/apt/lists/* \
    && corepack enable && corepack prepare pnpm@10.33.0 --activate
ENV CHROME_BIN=/usr/bin/chromium
USER node
ENV PATH="/home/node/.cargo/bin:${PATH}"
RUN curl -fsSL https://sh.rustup.rs -o /tmp/rustup.sh && sh /tmp/rustup.sh -y --no-modify-path --profile minimal --component rustfmt,clippy && rm /tmp/rustup.sh

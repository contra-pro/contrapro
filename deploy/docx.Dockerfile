# The development operator supplies an approved Debian reference with its digest.
ARG DOCX_DEBIAN_BASE
FROM ${DOCX_DEBIAN_BASE}

RUN apt-get update \
    && apt-get install -y --no-install-recommends libreoffice-writer-nogui fontconfig \
    && rm -rf /var/lib/apt/lists/*
COPY resources/fonts/noto-sans-arabic-8b0a1d0f5983/NotoSansArabic[[]wdth,wght].ttf /usr/local/share/fonts/ContratPro-NotoSansArabic.ttf
COPY resources/fonts/noto-sans-arabic-8b0a1d0f5983/OFL.txt /usr/local/share/doc/contratpro-font/OFL.txt
COPY --chmod=0555 deploy/docx-entrypoint.sh /usr/local/bin/contratpro-docx
RUN fc-cache -f && fc-match -f '%{family}\n' 'Noto Sans Arabic' | grep -F 'Noto Sans Arabic' \
    && mkdir -p /out

LABEL org.contratpro.docx.protocol="1"
ENV LANG=C.UTF-8 HOME=/tmp
USER 65534:65534
ENTRYPOINT ["/usr/local/bin/contratpro-docx"]

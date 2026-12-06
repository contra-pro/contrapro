#!/bin/sh
set -eu
umask 077

# From first stdin read to binary export. The outer Docker client has a separate deadline.
case "${1-}" in
    "") exec /usr/bin/timeout --signal=TERM --kill-after=2s 26s "$0" convert ;;
    convert) [ "$#" -eq 1 ] ;;
    *) exit 64 ;;
esac

# Fail before opening the document if the runtime silently ignored a cgroup limit.
[ "$(cat /sys/fs/cgroup/memory.max)" = 536870912 ]
[ "$(cat /sys/fs/cgroup/memory.swap.max)" = 0 ]
[ "$(cat /sys/fs/cgroup/pids.max)" = 64 ]
read -r quota period < /sys/fs/cgroup/cpu.max
[ "$quota" = "$period" ] && [ "$quota" != max ]
[ "$(ls -1 /sys/class/net)" = lo ]

limit=10485760
head -c "$((limit + 1))" > /tmp/contract.docx
input_size=$(wc -c < /tmp/contract.docx)
[ "$input_size" -gt 0 ] && [ "$input_size" -le "$limit" ]

# LibreOffice prints progress on stdout. The adapter's stdout is exclusively binary PDF.
/usr/bin/libreoffice -env:UserInstallation=file:///tmp/lo-profile \
    --headless --nologo --norestore --nodefault \
    --convert-to pdf:writer_pdf_Export --outdir /out /tmp/contract.docx \
    > /tmp/libreoffice.log 2>&1

output=/out/contract.pdf
[ -f "$output" ] && [ ! -L "$output" ]
output_size=$(wc -c < "$output")
[ "$output_size" -ge 8 ] && [ "$output_size" -le "$limit" ]
memory_peak=$(cat /sys/fs/cgroup/memory.peak)
cpu_usec=$(awk '$1 == "usage_usec" { print $2 }' /sys/fs/cgroup/cpu.stat)
printf 'CONTRATPRO_DOCX_METRICS memoryPeakBytes=%s cpuUsec=%s outputBytes=%s\n' "$memory_peak" "$cpu_usec" "$output_size" >&2
exec cat "$output"

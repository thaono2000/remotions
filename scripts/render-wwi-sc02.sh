#!/usr/bin/env bash
set -euo pipefail

profile="${1:-preview}"
repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
example_dir="$repo_root/packages/example"
concurrency="${WWI_CONCURRENCY:-6}"

case "$profile" in
	main)
		frames="0-449"
		output="$repo_root/renders/SC02_v6_main_preview_540p.mp4"
		scale="0.5"
		preset="superfast"
		crf="25"
		;;
	europe)
		frames="450-659"
		output="$repo_root/renders/SC02_v6_europe_preview_540p.mp4"
		scale="0.5"
		preset="superfast"
		crf="25"
		;;
	naval)
		frames="660-1049"
		output="$repo_root/renders/SC02_v6_naval_preview_540p.mp4"
		scale="0.5"
		preset="superfast"
		crf="25"
		;;
	map)
		frames="1050-1259"
		output="$repo_root/renders/SC02_v6_map_preview_540p.mp4"
		scale="0.5"
		preset="superfast"
		crf="25"
		;;
	preview)
		frames="0-1259"
		output="$repo_root/renders/SC02_v6_full_preview_540p.mp4"
		scale="0.5"
		preset="superfast"
		crf="25"
		;;
	v7-preview)
		frames="0-1259"
		output="$repo_root/renders/SC02_v7_full_preview_540p.mp4"
		scale="0.5"
		preset="superfast"
		crf="25"
		;;
	final)
		frames="0-1259"
		output="$repo_root/renders/SC02_militarism_v6.mp4"
		scale="1"
		preset="fast"
		crf="18"
		;;
	v7)
		frames="0-1259"
		output="$repo_root/renders/SC02_militarism_v7.mp4"
		scale="1"
		preset="fast"
		crf="18"
		;;
	*)
		echo "Usage: $0 {main|europe|naval|map|preview|final|v7-preview|v7}" >&2
		exit 2
		;;
esac

cd "$example_dir"
exec ./node_modules/.bin/remotion render \
	src/episode-01/index.tsx \
	WWI_EP1_SC02 \
	"$output" \
	--frames="$frames" \
	--scale="$scale" \
	--concurrency="$concurrency" \
	--x264-preset="$preset" \
	--crf="$crf" \
	--bundle-cache \
	--codec=h264 \
	--timeout=60000 \
	--muted \
	--log=info \
	--overwrite \
	--public-dir="$repo_root"

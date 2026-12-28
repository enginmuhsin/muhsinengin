#!/bin/bash
kos() { timeout 420 node onizleme/havada.cjs "$@" > onizleme-cikti/$1.txt 2>&1; }
kos once-hafif once 4 1920 911 hafif & kos sonra-hafif sonra 4 1920 911 hafif & kos sonra-telefon sonra 4 412 780 hafif & wait

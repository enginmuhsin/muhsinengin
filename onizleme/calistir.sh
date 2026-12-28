#!/bin/bash
# ikişerli koşar: runner'ın 4 çekirdeği var
kos() { timeout 900 node onizleme/havada.cjs "$@" > onizleme-cikti/$1.txt 2>&1; }
kos once-hizli once 1 1920 911 tam & kos once-yavas once 4 1920 911 tam & wait
kos sonra-yavas sonra 4 1920 911 tam & kos sonra-telefon sonra 4 412 780 hafif & wait

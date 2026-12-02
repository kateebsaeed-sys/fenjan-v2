#!/bin/bash
# cutn.sh N  -> cut sheet_artNN into art/
n=$1; f=$(printf "sheet_art%02d.png" $n)
cp /mnt/user-data/uploads/download/$f sheets/ && python3 cut.py sheets/$f $(python3 -c "
from d_art import ORDER
items=ORDER[($n-1)*9:$n*9]
names=[f'{c}-{i:02d}' for c,i in items]
if $n==14: names+= ['q-wc','q-fbrules','q-fbnick','q-gulfball','q-tunnel','q-ball']
print(','.join(names))")

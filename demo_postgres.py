"""Démonstration en lecture seule, sans configuration Python supplémentaire."""
from pathlib import Path
import subprocess,sys
root=Path(__file__).resolve().parent
queries=(root/'demo_postgres.sql').read_text(encoding='utf-8-sig').strip().split('\n\n')
for n,q in enumerate(queries,1):
    if sys.argv[1:] and str(n) not in sys.argv[1:]:
        continue
    print(q,flush=True)
    subprocess.run(['docker','compose','--env-file','.env.pfa','-f','compose.pfa.yml','exec','-T','db',
                    'psql','-X','-U','luxe','-d','ecommerceintel','-v','ON_ERROR_STOP=1',
                    '-c','BEGIN READ ONLY;\n'+q+'\nROLLBACK;'],cwd=root/'backend',check=True)

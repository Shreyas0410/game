import os
VAR = 2
exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'zombie.py'), encoding='utf8').read(), os.path.join(os.path.dirname(os.path.abspath(__file__)), 'zombie.py'), 'exec'))

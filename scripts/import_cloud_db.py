"""Helper script to import database/schema_cloud.sql into a Cloud MySQL database."""

import getpass
from pathlib import Path
import pymysql


def main():
    root = Path(__file__).resolve().parent.parent
    sql_path = root / 'database' / 'schema_cloud.sql'
    statements = [s.strip() for s in sql_path.read_text(encoding='utf-8-sig').split(';') if s.strip()]

    print('--- Cloud MySQL Schema Importer (Right-Click or Ctrl+Shift+V to paste) ---')
    host = input('Host: ').strip()
    port = int((input('Port (default 3306): ').strip() or '3306'))
    user = input('User: ').strip()
    database = input('Database Name: ').strip()
    password = getpass.getpass('Password (hidden while pasting/typing): ').strip()

    conn = pymysql.connect(
        host=host,
        port=port,
        user=user,
        password=password,
        database=database,
        charset='utf8mb4',
        autocommit=True,
    )
    try:
        with conn.cursor() as cur:
            for stmt in statements:
                cur.execute(stmt)
            cur.execute('SHOW TABLES;')
            tables = [row[0] for row in cur.fetchall()]
        print(f'\nSUCCESS! {len(tables)} tables ready in `{database}`:')
        for idx, t in enumerate(tables, 1):
            print(f'  {idx}. {t}')
    finally:
        conn.close()


if __name__ == '__main__':
    main()

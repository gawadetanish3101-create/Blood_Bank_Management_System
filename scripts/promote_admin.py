"""Promote an existing portal_user to Admin in Cloud MySQL and verify table row counts."""

import getpass
import pymysql


def main():
    print('--- Cloud MySQL Admin Promoter (Right-Click to paste) ---')
    host = input('Filess Host: ').strip()
    port = int((input('Filess Port (default 3306): ').strip() or '3306'))
    user = input('Filess User: ').strip()
    database = input('Filess Database: ').strip()
    password = getpass.getpass('Filess Password (hidden): ').strip()
    target_email = input('Google Email to make Admin: ').strip().lower()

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
            cur.execute('SELECT id, email, role FROM portal_user WHERE LOWER(email) = %s', (target_email,))
            row = cur.fetchone()
            if not row:
                print(f'\nUser `{target_email}` not found in `portal_user`. Sign in once with Google first!')
                return
            cur.execute(
                "UPDATE portal_user SET role = 'Admin', is_staff = 1, is_superuser = 1 WHERE id = %s",
                (row[0],),
            )
            cur.execute('SELECT COUNT(*) FROM donor')
            donor_count = cur.fetchone()[0]
            cur.execute('SELECT COALESCE(SUM(units_available), 0) FROM blood_stock')
            units_count = cur.fetchone()[0]
        print(f'\nSUCCESS! `{target_email}` is now Admin.')
        print(f'Verified Cloud DB data intact: {donor_count} donors, {units_count} blood stock units.')
        print('Now Logout on the website and Sign in with Google again!')
    finally:
        conn.close()


if __name__ == '__main__':
    main()

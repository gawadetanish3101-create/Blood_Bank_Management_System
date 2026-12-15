"""
Database driver bootstrap for MySQL on Windows and Linux.

Uses native mysqlclient (MySQLdb) when available, and falls back to pure-Python
PyMySQL wrapped for Django's official `django.db.backends.mysql` backend.
"""

try:
    import MySQLdb  # noqa: F401
except ImportError:
    import pymysql

    pymysql.version_info = (2, 2, 7, 'final', 0)
    pymysql.install_as_MySQLdb()

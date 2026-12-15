"""
Database driver bootstrap for MySQL on Windows and Linux.

Uses native mysqlclient (MySQLdb) when available, and falls back to pure-Python
PyMySQL wrapped for Django's official `django.db.backends.mysql` backend.
Also permits Django 4.2 LTS on Render to connect with managed MySQL 5.7.x (Filess.io).
"""

try:
    import MySQLdb  # noqa: F401
except ImportError:
    import pymysql

    pymysql.version_info = (2, 2, 7, 'final', 0)
    pymysql.install_as_MySQLdb()

try:
    from django.db.backends.mysql.features import DatabaseFeatures

    # Overwrite @cached_property descriptor on DatabaseFeatures so both MySQL 5.7 and 8.x are accepted
    DatabaseFeatures.minimum_database_version = (5, 7)
except ImportError:
    pass

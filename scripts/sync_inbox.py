#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把收件箱里主题含 WBINBOX 的邮件解析成工作台更新条目，追加进 data/phone-inbox.js。

邮件约定：
  主题：以 WBINBOX 开头，例如  WBINBOX 任务
  正文：一段 JSON（对象或数组），字段与 data/phone-inbox.js 一致
        task  { type:'task', title, ddl?, est?, pri?, cat?, course? }
        ddl   { type:'ddl', title, date?, time?, kind? }
        water { type:'water', d, t?, ml, note? }
  兼容纯文本：每行  task | 标题 | 日期   或   ddl | 标题 | 日期  或   water | 毫升

处理过的邮件会被标记为已读，条目按 id 去重，不会重复导入。
"""
import imaplib
import email
import json
import os
import re
from datetime import datetime
from email.header import decode_header

HOST = os.environ.get('IMAP_HOST', '').strip()
USER = os.environ.get('IMAP_USER', '').strip()
PASS = os.environ.get('IMAP_PASS', '').strip()
PREFIX = 'WBINBOX'
TARGET = 'data/phone-inbox.js'


def decode(value):
    if not value:
        return ''
    out = []
    for chunk, enc in decode_header(value):
        if isinstance(chunk, bytes):
            try:
                out.append(chunk.decode(enc or 'utf-8', 'ignore'))
            except Exception:
                out.append(chunk.decode('utf-8', 'ignore'))
        else:
            out.append(chunk)
    return ''.join(out)


def body_text(msg):
    if msg.is_multipart():
        for part in msg.walk():
            if part.get_content_type() == 'text/plain':
                payload = part.get_payload(decode=True)
                if payload:
                    return payload.decode(part.get_content_charset() or 'utf-8', 'ignore')
        return ''
    payload = msg.get_payload(decode=True)
    if not payload:
        return ''
    return payload.decode(msg.get_content_charset() or 'utf-8', 'ignore')


def make_id(msg, idx):
    mid = decode(msg.get('Message-ID', ''))
    if mid:
        return 'mail-' + re.sub(r'[^A-Za-z0-9]', '', mid)[-24:]
    return 'mail-%s-%s' % (idx, int(datetime.now().timestamp()))


def parse_payload(text, msg, idx):
    text = (text or '').strip()
    base = make_id(msg, idx)
    if not text:
        return []
    try:
        data = json.loads(text)
        if isinstance(data, dict):
            data = [data]
        if isinstance(data, list):
            out = []
            for i, item in enumerate(data):
                if not isinstance(item, dict):
                    continue
                item = dict(item)
                item.setdefault('id', base if len(data) == 1 else base + '-' + str(i))
                out.append(item)
            return out
    except Exception:
        pass
    out = []
    for line in text.splitlines():
        line = line.strip()
        if not line:
            continue
        bits = [b.strip() for b in line.split('|')]
        typ = bits[0].lower()
        if typ in ('task', '任务'):
            item = {'id': base + '-' + str(len(out)), 'type': 'task', 'title': bits[1] if len(bits) > 1 else line}
            if len(bits) > 2:
                item['ddl'] = bits[2]
            out.append(item)
        elif typ in ('ddl', '截止'):
            out.append({'id': base + '-' + str(len(out)), 'type': 'ddl',
                        'title': bits[1] if len(bits) > 1 else line,
                        'date': bits[2] if len(bits) > 2 else ''})
        elif typ in ('water', '喝水'):
            ml = re.search(r'(\d+)', bits[1] if len(bits) > 1 else line)
            out.append({'id': base + '-' + str(len(out)), 'type': 'water',
                        'd': datetime.now().strftime('%Y-%m-%d'),
                        'ml': int(ml.group(1)) if ml else 260, 'note': '邮件'})
    return out


def read_target():
    with open(TARGET, 'r', encoding='utf-8') as f:
        text = f.read()
    pos = text.rfind('window.WB_PHONE_INBOX')
    if pos < 0:
        return text, []
    eq = text.find('=', pos)
    semi = text.find(';', eq)
    if eq < 0 or semi < 0:
        return text, []
    raw = text[eq + 1:semi].strip()
    try:
        items = json.loads(raw)
    except Exception:
        items = []
    return text[:eq + 1], items


def write_target(prefix, items):
    body = json.dumps(items, ensure_ascii=False, indent=2)
    with open(TARGET, 'w', encoding='utf-8') as f:
        f.write(prefix + ' ' + body + ';\n')


def main():
    if not (HOST and USER and PASS):
        print('IMAP 配置缺失，跳过同步')
        return
    mail = imaplib.IMAP4_SSL(HOST)
    mail.login(USER, PASS)
    mail.select('INBOX')
    typ, data = mail.search(None, 'UNSEEN', 'SUBJECT', '"%s"' % PREFIX)
    ids = data[0].split() if data and data[0] else []
    prefix, items = read_target()
    known = {x.get('id') for x in items if isinstance(x, dict)}
    added = 0
    for idx, mid in enumerate(ids):
        typ, chunk = mail.fetch(mid, '(RFC822)')
        if not chunk or not chunk[0]:
            continue
        msg = email.message_from_bytes(chunk[0][1])
        for item in parse_payload(body_text(msg), msg, idx):
            if item.get('id') not in known:
                items.append(item)
                known.add(item.get('id'))
                added += 1
        mail.store(mid, '+FLAGS', '\\Seen')
    write_target(prefix, items)
    mail.logout()
    print('processed=%d added=%d total=%d' % (len(ids), added, len(items)))


if __name__ == '__main__':
    main()

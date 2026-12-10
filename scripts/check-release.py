"""Require an exact reviewed static file inventory before Pages upload."""
import argparse
import hashlib
import json
from pathlib import Path
import tempfile


def inventory(root):
    if not root.is_dir():
        raise ValueError('Missing static directory')
    result = {}
    for path in sorted(root.rglob('*')):
        if path.is_symlink():
            raise ValueError('Static output must not contain symbolic links')
        if path.is_file():
            result[path.relative_to(root).as_posix()] = hashlib.sha256(path.read_bytes()).hexdigest()
    return result


def verify(root, expected):
    actual = inventory(root)
    if not expected or actual != expected:
        raise ValueError('Static inventory differs from reviewed release: '
                         + ', '.join(sorted(k for k in actual.keys() | expected.keys()
                                           if actual.get(k) != expected.get(k))[:10]))
    required = {'index.html', 'LICENSE', 'PROJECT-NOTICE.md', 'THIRD_PARTY_SOFTWARE_LICENSES.md'}
    if not required <= actual.keys():
        raise ValueError('Required entry or notices missing')
    if any(Path(name).name in {'acquired-source-register.csv', 'acquired-source-register.json',
                               'integration-policy.json'} for name in actual):
        raise ValueError('Internal provenance must not be deployed')
    return hashlib.sha256(json.dumps(actual, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def self_test():
    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory)
        for name in ('index.html', 'LICENSE', 'PROJECT-NOTICE.md', 'THIRD_PARTY_SOFTWARE_LICENSES.md'):
            (root / name).write_text(name, encoding='utf-8')
        expected = inventory(root)
        verify(root, expected)
        for name, content in [('extra.txt', 'unreviewed'), ('index.html', 'changed')]:
            (root / name).write_text(content, encoding='utf-8')
            try:
                verify(root, expected)
            except ValueError:
                pass
            else:
                raise AssertionError('Unreviewed output accepted')
            if name == 'extra.txt':
                (root / name).unlink()
        (root / 'index.html').write_text('index.html', encoding='utf-8')
        (root / 'LICENSE').unlink()
        try:
            verify(root, inventory(root))
        except ValueError:
            pass
        else:
            raise AssertionError('Missing notice accepted')
    print('Release verifier self-check passed')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('directory', nargs='?', type=Path)
    parser.add_argument('--self-test', action='store_true')
    args = parser.parse_args()
    if args.self_test:
        self_test()
    else:
        if args.directory is None:
            parser.error('directory required')
        reference = Path(__file__).resolve().parent.parent / 'deployment' / 'release-files.json'
        expected = json.loads(reference.read_text(encoding='utf-8'))
        print(json.dumps({'files': len(expected), 'compiled_identity': verify(args.directory, expected)}))

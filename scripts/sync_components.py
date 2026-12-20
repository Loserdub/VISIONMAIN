"""
Trust Node Logic (VISIONMAIN) - Component & Knowledge Graph Synchronization Engine
Validates reusable partials and enforces canonical Person/Organization JSON-LD parity across main pages.
"""

import os
import glob
import re
import json
import copy

STALE_ID_MAP = {
    "https://trustnodelogic.com/void.html#softwareapplication": "https://trustnodelogic.com/void.html#webapp",
    "https://trustnodelogic.com/hybridproductionstandard.html#article": "https://trustnodelogic.com/hybridproductionstandard.html#standard",
    "https://trustnodelogic.com/music.html#loserdub": "https://trustnodelogic.com/loserdub.html#musicgroup",
}

SOCIAL_UTILITY_SKIP = {'404.html', 'bio.html', 'TOS.html', 'privacy.html', 'void15new.html'}

def load_component(name):
    path = os.path.join('components', name)
    if not os.path.exists(path):
        raise FileNotFoundError(f"Component not found: {path}")
    with open(path, 'r', encoding='utf-8') as f:
        return f.read()

def get_nav_key(fpath):
    fpath = fpath.replace('\\', '/')
    name = os.path.splitext(os.path.basename(fpath))[0].lower()
    if name in ['index', 'home']:
        return 'home'
    if 'field-note' in name:
        return 'field-notes'
    if 'hybrid' in name:
        return 'what-is-hybrid'
    if 'project' in name:
        return 'projects'
    if 'music' in name:
        return 'music'
    if 'about' in name:
        return 'about'
    if 'service' in name:
        return 'services'
    if 'contact' in name:
        return 'contact'
    return None

def validate_components():
    print("Validating components in components/ directory...")
    components = ['header.html', 'footer.html', 'booking-banner.html', 'person-schema.json', 'organization-schema.json']
    for comp in components:
        content = load_component(comp)
        if comp.endswith('.json'):
            json.loads(content)
        print(f"  [PASS] {comp} ({len(content)} bytes)")
    print("All component partials valid.\n")

def rewrite_stale_ids(node):
    changed = False
    if isinstance(node, dict):
        for k, v in list(node.items()):
            if k == '@id' and isinstance(v, str) and v in STALE_ID_MAP:
                node[k] = STALE_ID_MAP[v]
                changed = True
            elif rewrite_stale_ids(v):
                changed = True
    elif isinstance(node, list):
        for idx, item in enumerate(node):
            if isinstance(item, str) and item in STALE_ID_MAP:
                node[idx] = STALE_ID_MAP[item]
                changed = True
            elif rewrite_stale_ids(item):
                changed = True
    return changed

def sync_knowledge_graph():
    canonical_person = json.loads(load_component('person-schema.json'))
    canonical_org = json.loads(load_component('organization-schema.json'))
    ld_pattern = re.compile(r'(<script\s+type="application/ld\+json"\s*>)(.*?)(</script>)', re.DOTALL | re.IGNORECASE)

    main_pages = [
        f for f in sorted(glob.glob('*.html'))
        if not f.startswith('field-notes-') and f not in SOCIAL_UTILITY_SKIP
    ]

    updated_files = 0
    for fpath in main_pages:
        with open(fpath, 'r', encoding='utf-8', newline='') as f:
            raw = f.read()

        nl = '\r\n' if '\r\n' in raw else '\n'
        file_changed = False

        def replace_block(match):
            nonlocal file_changed
            open_tag, body, close_tag = match.groups()
            try:
                data = json.loads(body)
            except Exception:
                return match.group(0)

            if not isinstance(data, dict) or not isinstance(data.get('@graph'), list):
                return match.group(0)

            block_changed = rewrite_stale_ids(data['@graph'])

            for idx, item in enumerate(data['@graph']):
                if not isinstance(item, dict):
                    continue
                item_id = item.get('@id')
                if item_id == 'https://trustnodelogic.com/#person' or (item.get('@type') == 'Person' and item.get('name') == 'Justin Ray'):
                    target_person = copy.deepcopy(canonical_person)
                    if fpath == 'about.html' and isinstance(item.get('image'), dict):
                        target_person['image'] = item['image']
                    if fpath == 'about.html' and 'description' in item:
                        target_person['description'] = item['description']
                    if item != target_person:
                        data['@graph'][idx] = target_person
                        block_changed = True
                elif item_id == 'https://trustnodelogic.com/#organization':
                    target_org = copy.deepcopy(canonical_org)
                    if item != target_org:
                        data['@graph'][idx] = target_org
                        block_changed = True

            if not block_changed:
                return match.group(0)

            file_changed = True
            dumped = json.dumps(data, indent=2, ensure_ascii=False).replace('\n', nl)
            return f"{open_tag}{nl}{dumped}{nl}{close_tag}"

        new_raw = ld_pattern.sub(replace_block, raw)
        if file_changed and new_raw != raw:
            with open(fpath, 'w', encoding='utf-8', newline='') as f:
                f.write(new_raw)
            updated_files += 1

    print(f"Synchronized canonical Knowledge Graph across {updated_files} main page(s).\n")

if __name__ == '__main__':
    validate_components()
    sync_knowledge_graph()

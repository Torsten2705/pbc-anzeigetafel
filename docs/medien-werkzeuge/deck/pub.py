import json, os, re
B = '/tmp/claude-0/-home-user/872375da-6c5f-5794-804e-1d9b9aab2910/scratchpad'
SRC = B + '/deck2/project'
OUT = B + '/deck2pub/project'
os.makedirs(OUT + '/slides', exist_ok=True)
M = {
 'anmelden-form.jpg': 'b4db95bc058290052a2b689db1922fa8', 'anmeldung.jpg': '33d08aeda0bfeb206fcf5559a25804e2',
 'handy-ko.jpg': '81852d2ca0044e5a9d502d57c2517322', 'leit-anmeldungen.jpg': '230bb346ac1688588fa7118829cf6b43',
 'leit-neu.jpg': '3d60046aa58d0d8e683fe5f21ea906c1', 'leitstand-start.jpg': '3a3bd3973928ad2ad90b2e44026cfdf2',
 'liga-aufstellung.jpg': '3c262c60fde273b3d185d2eb8e9b8b39', 'liga-login.jpg': '96915040e90d8b5af8d94f2c11ae7a19', 'liga-verdeckt.jpg': 'ca77cac0a7cfbdbb3b09b0cbc2830263', 'kasse.jpg': '14cd36e021800d6d5bf7f375f89c3d1c', 'liga-bogen141.jpg': '3d078487ad2c1f73da05fe06ef7465e4',
 'liga-durchgang2.jpg': '7b75cf879a9c7b71c9c16ec14e9a5e5b', 'liga-spielbericht.jpg': '8f4468ce1305894419cb7aa20c35a337',
 'liga-tisch141.jpg': '49b2f5f2ea630271eea4bf31dc393ded', 'logo.png': 'e60bba00b71c255a841eca49ab7704d8',
 'monitor-ov.jpg': 'e100f85441a4e8fb11eeb0810fe03cb4', 'pub-gruppen.jpg': 'f7830039c85b6ad4535db6956dfaaa9d',
 'startseite.jpg': 'c3d4c953904029d824615f83f64f50c8', 'statistik.jpg': '50102c43b0e833ea3848fc3b1b825c13',
 'tafel-141.jpg': '29335a4da7dbb058a6c3fdd2351665e1', 'tafel-ende.jpg': '08daf78a9580fe20edd2c21a441726bd',
 'tafel-offline.jpg': 'c9a66898cceda23d1725e190b55a86f1', 'tafel-setup.jpg': 'fa0cb59f117c6e59a2435ca538a77e43',
 'tafel-spiel.jpg': 'eca1d41d83377360e29387e71df83d9b', 'tisch-bestaetigen.jpg': '663644cae10c4dd209a5b47b763cf27e',
 'tisch-offline.jpg': '690fed6c85edb68b9c85ce85184f8817', 'tisch-online.jpg': '30cb1fb9b86042ab3f9f4507eb40257f',
 'tisch-start.jpg': '5c283b549e091c7e7ac1caf1f7b64362', 'tv-ende.jpg': 'bdf987b35b780c9a1ee91578351763e6',
 'tv-gruppen.jpg': 'b834820c6f6fce74ffb89ac697c3b358', 'tv-halbfinale.jpg': '07c67dc35145d98518393e1ddf0fb39a',
}
d = json.load(open(SRC + '/deck.json'))
d['v'] = 5; d['lists'] = 'css'; d['format'] = {'v': 1, 'shared': ['project/deck.css']}
d['createdOnFiles'] = {'v': 1, 'at': '2026-12-06T01:17:16Z'}
d['cover'] = 'cover'
json.dump(d, open(OUT + '/deck.json', 'w'), ensure_ascii=False)
open(OUT + '/deck.css', 'w').write(open(SRC + '/deck.css').read())
for sid in d['order']:
    h = open(f'{SRC}/slides/{sid}.html').read()
    h = re.sub(r'src="@([^"]+)"', lambda m: 'src="/_blob/' + M[m.group(1)] + '"', h)
    open(f'{OUT}/slides/{sid}.html', 'w').write(h)
print(d['order'])

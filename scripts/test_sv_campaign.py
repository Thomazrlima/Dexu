import json,pathlib,unittest
D=pathlib.Path(__file__).parent/'output'
class TestSV(unittest.TestCase):
 def test_data(self):
  for g,other in [('scarlet',{990,937,10252}),('violet',{984,936,10251})]:
   d=json.loads((D/(g+'.json')).read_text());E={e[0]:e for e in d['entries']};A=d['acquisitionEvidence']; self.assertEqual(len(E),387);self.assertEqual(len(A),387);self.assertEqual(len(d['versionDex']['speciesIds']),400);self.assertEqual(d['contentScope'],{'includedDlc':[]});self.assertEqual(d['cutoff'],'before-first-story-finale');self.assertEqual(len(d['machineAccess']['verifiedNumbers']),168);self.assertFalse(set(E)&(other|{1007,1008,1017,1024,1025}));self.assertLessEqual(max(d['machineAccess']['verifiedNumbers']),171)
   for x in A.values():
    self.assertTrue(x['source'].startswith('https://'));self.assertTrue(x['locator']);
    if 'raw' in x:self.assertLessEqual(max(x['raw']['location'],x['raw']['actualLocation']),109)
   for i,rr in d['eligibleMoveRelations'].items():
    self.assertTrue(set(map(tuple,rr))<=set(map(tuple,E[int(i)][6])));self.assertTrue(all(m[1] in (1,4) for m in rr))
   self.assertEqual(d['rules']['abilitySystem'],'normal-slots-only')
if __name__=='__main__':unittest.main()

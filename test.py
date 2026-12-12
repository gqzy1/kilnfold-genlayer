"""Run with python test.py. The two observations are scripted fixtures."""
import sys
import json
from types import SimpleNamespace as NS, ModuleType
from pathlib import Path

class Return:
    def __init__(self, value):
        self.calldata = value

def consensus(leader, validator):
    result = leader()
    assert validator(Return(result)), "DISAGREEMENT"
    return result

def rejects(fn, reason):
    try:
        fn()
    except Exception as e:
        assert reason in str(e), e
        return
    raise AssertionError(reason)

m = sys.modules["genlayer"] = ModuleType("genlayer")
m.TreeMap = dict
m.gl = NS(Contract=object, message=NS(sender_address="Bob"),
          public=NS(write=lambda f:f, view=lambda f:f),
          vm=NS(Return=Return, run_nondet_unsafe=consensus),
          nondet=NS(exec_prompt=lambda *a, **k: next(outputs)))
import contract as c
example = json.loads(Path(__file__).with_name("example.json").read_text())

studio = c.KilnFold()
studio.plans = {}
grades = {"rows": [[5,6,"O"],[6,6,"B"],[8,10,"R"],[9,9,"R"]]}
arrange = lambda: studio.arrange(*example["arrange"]["args"])
outputs = iter([grades,{"rows":[[5,6,"R"],*grades["rows"][1:]]}])
rejects(arrange,"DISAGREEMENT")
assert not studio.plans
outputs = iter([grades]*2)
arrange()
rejects(arrange,"DUPLICATE")
assert json.loads(studio.inspect("bob","Ember01"))["loads"] == json.loads(Path(__file__).with_name("state-arrange.json").read_text())["loads"]
rejects(lambda:studio.seal("Ember01",'[[5,"O"],[9,"R"]]'),"INCOMPATIBLE")
m.gl.message.sender_address="Alice"
seal=lambda:studio.seal(*example["seal"]["args"])
rejects(seal,"LOCKED")
m.gl.message.sender_address="Bob"
seal()
rejects(seal,"LOCKED")
outputs=iter([{"rows":[[5,6,"O"],[0,0,"?"]]}]*2)
studio.arrange(*example["hold"]["args"])
rejects(lambda:studio.seal("Mist02","[]"),"LOCKED")

# Independently enumerate set partitions, checking each load against all 20 settings.
import random
rng=random.Random(43)
def optimum(rows,sizes,cap):
    bins=[]
    best=len(rows)
    def visit(i):
        nonlocal best
        if len(bins)>=best:return
        if i==len(rows):
            best=len(bins)
            return
        for group in list(bins)+[[]]:
            new=not group
            if new:bins.append(group)
            group.append(i)
            if sum(sizes[j] for j in group)<=cap and any(
                all(rows[j][0]<=cone<=rows[j][1] and rows[j][2] in (mode,"B") for j in group)
                for cone in range(1,11) for mode in "OR"):
                visit(i+1)
            group.pop()
            if new:bins.pop()
    visit(0)
    return best

for _ in range(240):
    n=rng.randint(2,8)
    sizes=[rng.randint(1,5) for _ in range(n)]
    rows=[[*sorted(rng.sample(range(1,11),2)),rng.choice("ORB")] for _ in sizes]
    plan=c.split(rows,sizes,6)
    assert len(plan)==optimum(rows,sizes,6)
    assert sorted(i for load in plan for i in load["items"])==list(range(n))
print("Lifecycle and 240 independent optimality checks passed")

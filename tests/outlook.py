"""Pin and replace research goals without starting, abandoning or paying for a project."""


def check_goal(page):
    js = page.evaluate
    sheet = page.locator('#win-lab .lab-sheet')
    state = js('[state.money,state.research?.id,state.research?.remaining]')
    page.set_viewport_size({'width': 1366, 'height': 850})
    js('readTechnology(22)')
    sheet.locator('[data-action="researchGoal:22"]').click()
    assert js('state.researchGoal') == 22
    sheet.locator('[data-fold="lab-outlook"] > summary').click()
    sheet.locator('[data-fold="lab-market"] > summary').click()
    assert sheet.locator('[data-fold="lab-market"]').is_visible()
    assert js('[state.money,state.research?.id,state.research?.remaining]') == state

    # A phone can change the goal to a process and keep the running experiment intact.
    page.set_viewport_size({'width': 375, 'height': 812})
    js('readTechnology(17)')
    sheet.locator('[data-action="researchGoal:17"]').tap()
    assert js('state.researchGoal') == 17
    assert js("saveLocal('resume')")
    page.reload(timeout=30000)
    page.wait_for_function('hasControl && !games.open && !registry.open && !speed')
    assert js('state.researchGoal') == 17
    js("panels.replaceChildren();readTechnology(17)")
    sheet.locator('[data-fold="lab-outlook"] > summary').tap()
    assert sheet.locator('[data-fold="lab-outlook"] [data-action="panel:production"]').is_visible()

    # Each locale must render every project without invalid quantities or missing action help.
    assert js("""()=>{
        const saved=language, errors=[]
        try {
            const sample=document.createElement('section')
            for(const code of Object.keys(languageNames)) {
                setLanguage(code)
                for(const id of techniques.keys()) {
                    sample.innerHTML=researchOutlook(state,id)
                    translateTree(sample)
                    if(/undefined|NaN|Infinity|\\{\\d\\}/.test(sample.textContent)) errors.push([code,id])
                    const german=/Als Forschungsziel|Forschungsziel wechseln|Ziel entfernen|Laborbelegung|Marktannahmen|Weniger Kapital/
                    if(code!=='de'&&german.test(sample.textContent)) errors.push([code,id])
                }
                if(!actionHelp('researchGoal')||!actionHelp('clearResearchGoal')) errors.push(code)
            }
        } finally {setLanguage(saved)}
        return errors
    }""") == []
    sheet.locator('[data-action="clearResearchGoal"]').press('Enter')
    assert js('state.researchGoal===undefined')
    assert js('[state.money,state.research?.id,state.research?.remaining]') == state

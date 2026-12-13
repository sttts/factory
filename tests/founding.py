"""Use the player-facing company register and game menu."""


def found_company(page, director='Greta Dorn', company='Blech & Co.'):
    if page.locator('#games.splash[open]').is_visible() and not page.locator('#registry').is_visible():
        page.locator('#newCompany').click()
    page.locator('#directorName').fill(director)
    page.locator('#companyName').fill(company)
    page.locator('#register').click()
    page.locator('#registry').wait_for(state='hidden')


def found_workshop(page, company='Blech & Co.', layout=0):
    """Keep the real founding deed, full hall and district, paused on the first tick."""
    if not page.locator('#games[open]').is_visible():
        page.locator('#gameMenu').click()
    page.locator('#newCompany').click()
    page.locator(f'#hallLayouts input[value="{layout}"]').check()
    page.evaluate("registryForm.addEventListener('submit',()=>setSpeed(0),{once:true})")
    found_company(page, company=company)
    assert page.evaluate('state.extendedHall && hallBack(state)===-6 && state.time===0 && !speed')


def select_language(page, code):
    page.locator('#gameMenu').click()
    page.locator('#language').select_option(code)
    page.locator('#leaveGames').click()


def toggle_audio(page):
    page.locator('#gameMenu').click()
    page.locator('#audio').click()
    page.locator('#leaveGames').click()


def department(page, name, item=None, *, touch=False):
    """Navigate via the visible header and the same destination a player would select."""
    def choose(selector):
        button = page.locator(selector)
        if touch:
            button.tap()
        else:
            button.click()

    choose(f'header [data-panel="{name}"]')
    if name not in ('clock', 'account'):
        choose(f'#deskMenu [data-destination="{item or name}"]')

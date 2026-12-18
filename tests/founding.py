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


def acknowledge_party(page, *, touch=False):
    """Toast milestones queued during a time jump before interacting with the map."""
    party = page.locator('#party')
    if party.is_visible():
        button = party.locator('.primary-action')
        (button.tap if touch else button.click)()
        assert party.is_hidden()


def select_language(page, code):
    page.locator('#gameMenu').click()
    page.locator('#language').select_option(code)
    page.locator('#leaveGames').click()


def toggle_audio(page):
    page.locator('#gameMenu').click()
    page.locator('#audio').click()
    page.locator('#leaveGames').click()


def department_menu(page, name, *, touch=False):
    """The order shortcuts sit on the crate in the bottom bar."""
    # The one phone icon opens the order book first. Tap it again for the related desks.
    if name == 'order' and page.evaluate("$('#deals').icons && $('#counter').getAttribute('aria-expanded')==='false'"):
        counter = page.locator('#counter')
        (counter.tap if touch else counter.click)()
    button = page.locator('#counter .order-shortcut' if name == 'order' else f'#desk-{name}')
    (button.tap if touch else button.click)()


def department(page, name, item=None, *, touch=False):
    """Navigate via the same menu a player would use."""
    if name in ('clock', 'account') or (name in ('paper', 'guide') and not item):
        button = page.locator(f'header [data-panel="{name}"]')
    else:
        department_menu(page, name, touch=touch)
        button = page.locator(f'#deskMenu [data-destination="{item or name}"]')
    (button.tap if touch else button.click)()

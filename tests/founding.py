"""Use the player-facing company register and game menu."""


def press(button, *, touch=None):
    # WebKit and Firefox can emulate touch while reporting zero maxTouchPoints.
    if touch is None:
        touch = button.page.evaluate("matchMedia('(pointer: coarse)').matches")
    (button.tap if touch else button.click)()


def found_company(page, director='Greta Dorn', company='Blech & Co.', *, touch=None):
    if page.locator('#games.splash[open]').is_visible() and not page.locator('#registry').is_visible():
        press(page.locator('#newCompany'), touch=touch)
    page.locator('#directorName').fill(director)
    page.locator('#companyName').fill(company)
    founding = page.evaluate('registry.founding')
    press(page.locator('#register'), touch=touch)
    page.locator('#registry').wait_for(state='hidden')
    if founding:
        prompt = page.locator('#firstDesk[open]')
        prompt.wait_for()
        assert prompt.locator('#askHilde').is_enabled()
        press(prompt.locator('#runMyself'), touch=touch)
        assert not page.locator('#firstDesk').is_visible()


def found_workshop(page, company='Blech & Co.', layout=0):
    """Keep the real founding deed, full hall and district, paused on the first tick."""
    if not page.locator('#games[open]').is_visible():
        press(page.locator('#gameMenu'))
    press(page.locator('#newCompany'))
    plan = page.locator(f'#hallLayouts input[value="{layout}"]')
    press(plan)
    assert plan.is_checked()
    page.evaluate("registryForm.addEventListener('submit',()=>setSpeed(0),{once:true})")
    found_company(page, company=company)
    assert page.evaluate('state.extendedHall && hallBack(state)===-6 && state.time===0 && !speed')


def prepare_shared_lines(page):
    """Build the second line, start both products and leave one order waiting for a line."""
    page.evaluate("""() => {
      setSpeed(0)
      const s=state=startShift(undefined,0,112350)
      arrangeWorkshop(s,0)
      s.skills.push(1)
      s.money=8000
      s.stock[1]=100
      s.talks=false
      const plan=parallelPlan(s,1)
      if(!orderRemodel(s,plan.plan)) throw Error('cannot build')
      for(let i=0;i<200&&s.remodel;i++) tick(s,.1,false)
      selectOrder(s,{...marketLot(s,1),qty:18})
      selectOrder(s,{...marketLot(s,0),qty:36})
      for(let i=0;i<20;i++) tick(s,.1,false)
    }""")


def acknowledge_party(page, *, touch=False):
    """Toast milestones queued during a time jump before interacting with the map."""
    party = page.locator('#party')
    if party.is_visible():
        button = party.locator('.primary-action')
        (button.tap if touch else button.click)()
        assert party.is_hidden()


def select_language(page, code, *, touch=None):
    press(page.locator('#gameMenu'), touch=touch)
    page.locator('#language').select_option(code)
    press(page.locator('#leaveGames'), touch=touch)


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

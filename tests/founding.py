"""Use the player-facing company register and game menu."""


def found_company(page, director='Greta Dorn', company='Blech & Co.'):
    if page.locator('#games.splash[open]').is_visible() and not page.locator('#registry').is_visible():
        page.locator('#newCompany').click()
    page.locator('#directorName').fill(director)
    page.locator('#companyName').fill(company)
    page.locator('#register').click()
    page.locator('#registry').wait_for(state='hidden')


def select_language(page, code):
    page.locator('#gameMenu').click()
    page.locator('#language').select_option(code)
    page.locator('#leaveGames').click()


def toggle_audio(page):
    page.locator('#gameMenu').click()
    page.locator('#audio').click()
    page.locator('#leaveGames').click()

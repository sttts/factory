"""Use the player-facing registration form before exercising a new company."""


def found_company(page, director='Greta Dorn', company='Blech & Co.'):
    page.locator('#directorName').fill(director)
    page.locator('#companyName').fill(company)
    page.locator('#register').click()
    page.locator('#registry').wait_for(state='hidden')

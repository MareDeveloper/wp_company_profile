const companyName = 'ggg'
describe('APR scraping', () => {
  const data = {};


  it('Dohvata podatke firme', () => {
    cy.visit('https://pretraga.apr.gov.rs/search');

    cy.get('input[placeholder="Унесите пословно име / Назив"]').should('be.visible');
    cy.get('input[placeholder="Унесите пословно име / Назив"]').type(companyName).wait(2000);
    cy.get('.Search_dropdownValueContainer__dbV6C').first().should('contain.text', 'Изаберите регистар...').click().wait(2000);
    cy.get('div[role="listbox"]').should('be.visible');
    cy.get('div[role="listbox"]').children().eq(2).click().wait(2000);

    cy.get('.Search_dropdownValueContainer__dbV6C').eq(1).should('contain.text', 'Изаберите статус...').click().wait(2000);
    cy.get('div[role="listbox"]').should('be.visible');
    cy.get('div[role="listbox"]').children().first().click().wait(2000);

    cy.get('.Search_buttonLabel__3sPu-').click().wait(3000);

    // Change row for firm in eq(0)
    cy.get('tbody > tr').eq(2).find('td').first().find('button').children().first().click().wait(3000);

    cy.get('tbody:nth-child(1)').find('tr').eq(0).find('td').eq(1).find('span').invoke('text').then((text) => {
      data.naziv = text.trim();
    }).wait(2000);

    cy.get('tbody:nth-child(1)').find('tr').eq(1).find('td').eq(1).find('span').invoke('text').then((text) => {
      data.poslovno_ime = text.trim();
    }).wait(2000);

    cy.get('#poslovni_podaci').click().wait(2000);

    cy.get('#poslovni_podaci').children().eq(1).children().children().children().children()
    .contains('Остали идентификациони подаци').parent()
    .children().eq(1)
    .children().first().children().children().children().children().eq(1).children().first().should('be.visible')

    cy.get('#poslovni_podaci').children().eq(1).children().children().children().children()
    .contains('Остали идентификациони подаци').parent()
    .children().eq(1)
    .children().first().children().children().children().children().eq(1).children().first().invoke('text').then((text) => {
      data.pib = text.trim();
    }).wait(2000);

    cy.get('#poslovni_podaci').children().eq(1).children().children().children().children()
    .contains('Текући рачуни').parent()
    .children().eq(1)
    .children().first().children().children().children().children().eq(1).children().first().should('be.visible')

    cy.get('#poslovni_podaci').children().eq(1).children().children().children().children()
    .contains('Текући рачуни').parent()
    .children().eq(1)
      .children().first().children().children().children().children().eq(1).children().first().invoke('text').then((text) => {
      data.tekuci_racun = text.trim();
    }).wait(2000);

    cy.get('#licni_podaci_preduzetnika').click().wait(2000);

    cy.get('#licni_podaci_preduzetnika').children().first().children().children().first().invoke('css', 'color').then((color) => {
      if(color !== 'rgb(151, 159, 183)') {
        cy.get('#licni_podaci_preduzetnika').children().eq(1).children().children().children().children().children().eq(1)
          .children().children().first().children().eq(1).children().first().should('be.visible')

        cy.get('#licni_podaci_preduzetnika').children().eq(1).children().children().children().children().children().eq(1)
          .children().children().first().children().eq(1).children().first().invoke('text').then((text) => {
          data.ime_prezime = text.trim();
        }).wait(2000);
      }
      else {
        data.ime_prezime = 'Nije pronadjeno ime i prezime kod ovog preduzetnika';
      }

    });

    cy.get('#podaci_o_adresama').click().wait(2000);
    cy.get('#podaci_o_adresama').children().first().children().children().first().invoke('css', 'color').then((color) => {
      if(color !== 'rgb(151, 159, 183)') {
        cy.get('#podaci_o_adresama').children().eq(1).children().children().children().children()
        .contains('Адреса седишта').parent()
        .children().eq(1).children().first().children().children().children().then(($visibleAddressItems) => {

          const labels = ['Општина', 'Место', 'Улица', 'Број и слово', 'Број поште'];
          const dataKeys = ['opstina', 'mesto', 'ulica', 'broj', 'broj_poste'];

          for (let i = 0; i < labels.length; i++) {
            const $item = $visibleAddressItems.eq(i);
            if ($item.length) {
              cy.wrap($item).children().first().invoke('text').then((labelText) => {
                if (labelText.trim() === labels[i]) {
                  cy.wrap($item).children().eq(1).invoke('text').then((valueText) => {
                    data[dataKeys[i]] = valueText.trim();
                  });
                } else {
                  data[dataKeys[i]] = 'Mora se uneti ručno';
                }
              });
            } else {
              data[dataKeys[i]] = 'Mora se uneti ručno';
            }
          }
        }).wait(2000);

        cy.get('#podaci_o_adresama').children().eq(1).children().children().children().children().then($emailField => {
          if ($emailField.length < 2) {
            data.imejl = 'Nije pronađen imejl kod ovog preduzetnika';
          }
          else {
            cy.get('#podaci_o_adresama').children().eq(1).children().children().children().children()
            .contains('Адреса за пријем електронске поште').parent()
            .children().eq(1).children().first().children().children().children().children().eq(1).children().first().should('be.visible')

            cy.get('#podaci_o_adresama').children().eq(1).children().children().children().children()
            .contains('Адреса за пријем електронске поште').parent()
            .children().eq(1).children().first().children().children().children().children().eq(1).children().first().invoke('text').then((text) => {
              data.imejl = text.trim();
            }).wait(2000);
          }
        })
        
      }
      else {
        data.opstina = 'Nije pronađena opstina adresa kod ovog preduzetnika';
        data.mesto = 'Nije pronađena mesto adresa kod ovog preduzetnika';
        data.ulica = 'Nije pronađena ulica adresa kod ovog preduzetnika';
        data.broj = 'Nije pronađena broj adresa kod ovog preduzetnika';
        data.broj_poste = 'Nije pronađena broj pošte adresa kod ovog preduzetnika';
        data.imejl = 'Nije pronađen imejl kod ovog preduzetnika';
      }
    });


    cy.get('#kontakt_podaci').click().wait(2000);

    cy.get('#kontakt_podaci').children().first().children().children().first().invoke('css', 'color').then((color) => {
      if(color !== 'rgb(151, 159, 183)') {
        cy.get('#kontakt_podaci').children().eq(1).children().children().children().children().first().children().children()
          .children().children().eq(1).children().first().should('be.visible')

        cy.get('#kontakt_podaci').children().eq(1).children().children().children().children().first().children().children()
        .children().children().eq(1).children().first().invoke('text').then((text) => {
          data.telefon = text.trim();
        }).wait(2000);
      }
      else {
        data.telefon = 'Nije pronađen telefon kod ovog preduzetnika';
      }
    });

    

    cy.readFile('cypress/fixtures/scrapedData.json', { timeout: 10000 }).then((firms) => {
      const allFirms = Array.isArray(firms) ? firms : [];
      allFirms.push(data);
      cy.writeFile('cypress/fixtures/scrapedData.json', allFirms);
    });

  });
});
import { ordersCacheKey, reviewsCacheKey } from '../lib/api'
import { clearCache } from '../lib/persistentCache'
import { getCachedUser } from '../lib/userIdCache'

export const getSetting = (key: string): boolean => {
  const defaults = {
    showComparisons: true,
    showStats: true,
    showStoreFix: true,
    showReviews: false,
  } as Record<string, boolean>
  // @ts-expect-error: Cannot find name
  return GM_getValue(key, defaults[key] || false)
}

const setSetting = (key: string, value: boolean): void => {
  // @ts-expect-error: Cannot find name
  GM_setValue(key, value)
}

const renderClearCacheButton = (): Element => {
  const wrapper = document.createElement('div')
  wrapper.style.marginTop = '1rem'

  const button = document.createElement('button')
  button.type = 'button'
  button.classList.add('btn', 'btn-default')
  button.textContent = 'Rensa cache'

  const status = document.createElement('span')
  status.style.marginLeft = '1rem'
  status.style.color = '#3c763d'
  status.style.fontSize = '12px'

  button.addEventListener('click', () => {
    const user = getCachedUser()
    if (!user) {
      status.style.color = '#d50855'
      status.textContent = 'Kunde inte hitta användare.'
      return
    }
    clearCache(ordersCacheKey(user.id))
    clearCache(reviewsCacheKey(user.id))
    status.style.color = '#3c763d'
    status.textContent = 'Cache rensad.'
  })

  wrapper.appendChild(button)
  wrapper.appendChild(status)
  return wrapper
}

const renderSettingCheckbox = (settingKey: string, labelText: string, warningText: string | undefined = undefined): Element => {
  const settingValue = getSetting(settingKey)

  const label = document.createElement('label')
  label.classList.add('checkbox-wrap', '_small')
  if (settingValue) label.classList.add('_checked')

  const inputElem = document.createElement('input')
  inputElem.type = 'checkbox'
  label.appendChild(inputElem)

  const checkboxSpan = document.createElement('span')
  checkboxSpan.classList.add('checkbox')
  if (settingValue) {
    checkboxSpan.classList.add('checked')
    const checkmarkSpan = document.createElement('span')
    checkmarkSpan.classList.add('checkmark')
    checkboxSpan.appendChild(checkmarkSpan)
  }
  label.appendChild(checkboxSpan)

  const labelSpan = document.createElement('span')
  labelSpan.classList.add('checkbox-label')
  labelSpan.textContent = labelText
  label.appendChild(labelSpan)

  if (warningText) {
    const warningSpan = document.createElement('span')
    warningSpan.textContent = warningText
    warningSpan.style.width = '60%'
    warningSpan.style.position = 'relative'
    warningSpan.style.left = '5rem'
    warningSpan.style.color = '#d50855'
    warningSpan.style.fontSize = '11px'
    labelSpan.appendChild(warningSpan)
  }

  const renderState = (checked: boolean): void => {
    if (checked) {
      label.classList.add('_checked')
      checkboxSpan.classList.add('checked')
      const checkmarkSpan = document.createElement('span')
      checkmarkSpan.classList.add('checkmark')
      checkboxSpan.appendChild(checkmarkSpan)
    } else {
      label.classList.remove('_checked')
      checkboxSpan.classList.remove('checked')
      if (checkboxSpan.firstElementChild) {
        checkboxSpan.removeChild(checkboxSpan.firstElementChild)
      }
    }
  }

  renderState(getSetting(settingKey))
  label.addEventListener('input', () => {
    const newValue = !getSetting(settingKey)

    // update it in storage
    setSetting(settingKey, newValue)

    // update the rendered state
    renderState(newValue)
  })

  return label
}

const renderPanel = (title: string, contents: Element[]): HTMLDivElement => {
  const panelDiv = document.createElement('div')
  panelDiv.classList.add('panel', 'panel-primary')

  const panelHeading = document.createElement('div')
  panelHeading.classList.add('panel-heading')
  panelDiv.appendChild(panelHeading)

  const h3 = document.createElement('h3')
  h3.classList.add('panel-title')
  h3.textContent = title
  panelHeading.appendChild(h3)

  const panelBody = document.createElement('div')
  panelBody.classList.add('text-group', 'panel-body')
  contents.forEach((contentElement) => {
    panelBody.appendChild(contentElement)
  })
  panelDiv.appendChild(panelBody)

  return panelDiv
}

const SETTINGS_PANEL_ID = 'userscript-settings'

export const appendScriptSettings = (): void => {
  // Routing runs on script start, on window load and on every URL change, so this
  // can be called several times for the same page. Only add the panel once.
  if (document.getElementById(SETTINGS_PANEL_ID)) return

  const endOfSettingsClearfix = document.querySelector('.profile-settings > .clearfix')

  if (!endOfSettingsClearfix) {
    console.error('Couldnt find the end of the settings page. Maybe it hasnt rendered yet?')
    return
  }

  const userscriptSettingsDiv = document.createElement('div')
  userscriptSettingsDiv.id = SETTINGS_PANEL_ID
  userscriptSettingsDiv.classList.add('col-md-12')

  const reloadPageDisclaimer = document.createElement('p')
  reloadPageDisclaimer.textContent = 'Ändring av vissa inställningar kräver att sidan laddas om.'

  const settingsContents = [
    reloadPageDisclaimer,
    renderSettingCheckbox('showComparisons', 'Visa jämförelseverktyget på kategorisidor'),
    renderSettingCheckbox('showStats', 'Visa statistiksidan'),
    renderSettingCheckbox('showStoreFix', 'Visa rensa favoritbutik fix'),
    renderSettingCheckbox('showReviews', 'Visa recensioner', 'Recensioner är en trafikintensiv feature och kan påverka din upplevelse hos webhallen. Genom att aktivera detta godkänner du att du förstår innebörden av detta och att inte missbruka denna feature!'),
    renderClearCacheButton(),
  ]

  const panelDiv = renderPanel('Userscript-inställningar', settingsContents)
  userscriptSettingsDiv.appendChild(panelDiv)

  endOfSettingsClearfix.parentElement?.insertBefore(userscriptSettingsDiv, endOfSettingsClearfix)
}

import 'expect-puppeteer';
import { login, logout } from './common';

// Define the types of algorithms available for configuration
const TYPES: string[] = ['2D', '3D Single-Plane', '3D Bi-Plane'];
// Suffix to append to the configuration name for identification
const CONFIG_NAME_SUFFIX = "'s name";

/**
 * Deletes all existing configuration entries from the table to ensure a clean state before tests.
 */
async function deleteAllConfigurations(): Promise<void> {
  await page.waitForSelector('table', { visible: true, timeout: 10000 });

  // Check if the table is already empty
  const noDataExists = await page.$eval(
    'table',
    (table) => table.textContent?.includes('No data') ?? false,
  );

  if (noDataExists) {
    return;
  }
  // Select all entries and initiate batch deletion
  await page.waitForSelector('input.ant-checkbox-input', { visible: true });
  await page.click('input.ant-checkbox-input');
  await page.$$eval('button', (buttons) => {
    const button = buttons.find((btn) => btn.textContent?.trim() === 'Batch deletion');
    if (button) button.click();
  });

  // Function to click the 'Delete' button in the modal
  const clickDeleteButton = async () => {
    await page.$$eval('.ant-modal-content button', (buttons) => {
      const deleteButton = buttons.find((btn) => btn.textContent?.trim() === 'Delete');
      if (deleteButton && !deleteButton.disabled) deleteButton.click();
    });
  };

  await clickDeleteButton();

  try {
    // Wait for the deletion modal to disappear
    await page.waitForFunction(() => !document.querySelector('.ant-modal-content'), {
      timeout: 10000,
    });
  } catch {
    // Retry clicking 'Delete' if the modal doesn't disappear
    await clickDeleteButton();
    await page.waitForFunction(() => !document.querySelector('.ant-modal-content'), {
      timeout: 10000,
    });
  }
  try {
    // Wait for the deletion modal to disappear
    await page.waitForFunction(() => !document.querySelector('.ant-modal-content'), {
      timeout: 10000,
    });
  } catch {
    // Retry clicking 'Delete' if the modal doesn't disappear
    await clickDeleteButton();
    await page.waitForFunction(() => !document.querySelector('.ant-modal-content'), {
      timeout: 10000,
    });
  }

  // Confirm that the table is now empty
  await expect(page).toMatchElement('table', { text: 'No data', timeout: 30000 });
}

/**
 * Creates a new configuration entry with the specified algorithm type.
 */
async function createConfigurationEntry(algorithmType: string): Promise<void> {
  await expect(page).toClick('button', { text: 'New' });

  // Wait for the "New Configuration" modal to appear
  const XPathModalTitle = `::-p-xpath(//div[contains(@class, 'ant-modal-title') and text()='New Configuration'])`;
  await page.waitForSelector(XPathModalTitle, { visible: true, timeout: 15000 });

  // Find the <label> element with the text "Name" and retrieve its 'for' attribute, which corresponds to the id of the associated <input> element
  const nameInputId = await page.$$eval('label[for]', (labels) => {
    const label = labels.find((label) => label.textContent?.trim() === 'Name');
    return label ? label.getAttribute('for') : null;
  });

  if (!nameInputId) throw new Error('Name input field not found.');

  const nameInputSelector = `input[id="${nameInputId}"]`;
  // Triple-click the input field to select all existing text
  await page.click(nameInputSelector, { clickCount: 3 });
  await page.type(nameInputSelector, algorithmType + CONFIG_NAME_SUFFIX);

  // Locate and fill the "Algorithm type" input field
  const algTypeId = await page.$$eval('label[for]', (labels) => {
    const label = labels.find((label) => label.textContent?.trim() === 'Algorithm type');
    return label ? label.getAttribute('for') : null;
  });

  if (!algTypeId) throw new Error('Algorithm type input field not found.');

  const algTypeSelector = `input[id="${algTypeId}"]`;
  await page.click(algTypeSelector, { clickCount: 3 });
  await page.type(algTypeSelector, algorithmType);
  await page.keyboard.press('Enter');

  // Proceed to the next step in the form
  await expect(page).toClick('button', { text: 'Next' });

  // Fill all visible number input fields with the value '1'
  const inputs = await page.$$eval(
    'input[type="number"]:not([disabled]), input.ant-input-number-input:not([disabled])',
    (inputs) => {
      return inputs
        .filter((input) => input.offsetParent !== null) // Ensure the input is visible
        .map((input) => input.id);
    },
  );

  for (const inputId of inputs) {
    if (inputId) {
      await page.focus(`input[id="${inputId}"]`);
      await page.type(`input[id="${inputId}"]`, '1');
    }
  }

  // Check all unchecked checkboxes
  const checkboxes = await page.$$('input[type="checkbox"].ant-checkbox-input');
  for (const checkbox of checkboxes) {
    const isChecked = await checkbox.evaluate((el) => (el as HTMLInputElement).checked);
    if (!isChecked) {
      await checkbox.click();
    }
  }

  // Complete the form by clicking "Next" and then "Finish"
  await expect(page).toClick('button', { text: 'Next' });
  await expect(page).toClick('button', { text: 'Finish' });

  // Verify that the new configuration appears in the table
  await expect(page).toMatchElement('tr', { text: algorithmType, timeout: 15000 });
}
const clickButtonWithText = async (text: string): Promise<void> => {
  await page.$$eval(
    'button',
    (buttons, buttonText) => {
      const button = buttons.find((btn) => btn.textContent?.trim() === buttonText);
      if (button) button.click();
      else throw new Error(`Button with text "${buttonText}" not found.`);
    },
    text,
  );
};
// The top-level before* and after* hooks apply to every test in a file
beforeEach(async () => {
  await login();
  await page.goto(baseURL, { waitUntil: 'networkidle0' });
  await deleteAllConfigurations(); // Ensure the configuration table is empty
});

afterEach(() => {
  return logout();
});

// Define the end-to-end test suite for creating configurations
describe('Create', () => {
  it('should create a config with each algorithm type', async () => {
    for (const algtype of TYPES) {
      await createConfigurationEntry(algtype);
      // Verify the new configuration is listed in the table
      await expect(page).toMatchElement('tr.ant-table-row', {
        text: algtype + CONFIG_NAME_SUFFIX,
        timeout: 15000,
      });
    }
  }, 100000); // Set a maximum timeout of 100 seconds for this test
});

// Define the end-to-end test suite for updating configurations
describe('Update', () => {
  it('should update the first config', async () => {
    const algorithmType = TYPES[0];
    await createConfigurationEntry(algorithmType);

    // Click the 'Edit' button for the specific configuration
    await page.$$eval(
      'tr.ant-table-row',
      (rows, algorithmType) => {
        for (const row of rows) {
          if (row.textContent?.includes(algorithmType)) {
            const editButton = row.querySelector('button');
            if (editButton && editButton.textContent?.trim() === 'Edit') {
              editButton.click();
              return;
            }
          }
        }
        throw new Error(`Edit button for "${algorithmType}" not found.`);
      },
      algorithmType,
    );

    // Locate and update the "Name" input field
    const nameInputSelector = await page.$$eval('label[for]', (labels) => {
      const label = labels.find((label) => label.textContent?.trim() === 'Name');
      return label ? `input[id="${label.getAttribute('for')}"]` : null;
    });

    if (!nameInputSelector) throw new Error('Name input field not found.');
    await page.waitForSelector(nameInputSelector, { visible: true, timeout: 10000 });
    await page.click(nameInputSelector, { clickCount: 3 });
    await page.type(nameInputSelector, 'Edited');

    // Navigate through the form steps to complete the update
    await clickButtonWithText('Next');
    await clickButtonWithText('Next');
    await clickButtonWithText('Finish');

    // Verify that the updated configuration appears in the table
    await page.waitForFunction(
      () => {
        const rows = Array.from(document.querySelectorAll('tr.ant-table-row'));
        return rows.some((row) => row.textContent?.includes('Edited') ?? false);
      },
      { timeout: 30000 },
    );

    await expect(page).toMatchElement('tr.ant-table-row', { text: 'Edited', timeout: 10000 });
  }, 100000); // Set a maximum timeout of 100 seconds for this test
});

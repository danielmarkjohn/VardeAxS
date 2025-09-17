

import { Menubar } from 'primereact/menubar'
import { MenuItem } from 'primereact/menuitem';
import * as mdIcons from 'react-icons/md';
import { AddReward } from './Registration/AddReward';
import { Listing } from './Listing/Listing';
import { DialogResult, useDialog } from '@cratis/applications.react/dialogs';
import { Page } from '../../Components/Common';

export const Rewards = () => {
    const [AddAuthorDialog, showAddAuthorDialog] = useDialog(AddReward);

    const menuItems: MenuItem[] = [
        {
            label: 'Add Author',
            icon: mdIcons.MdPersonAdd,
            command: async () => {
                await showAddAuthorDialog();
            }
        }
    ];

    return (
        <Page title="Authors">
            <Menubar model={menuItems} />
            <Listing />

            <AddAuthorDialog />
        </Page>
    );
};

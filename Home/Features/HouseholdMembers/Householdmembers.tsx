import { Menubar } from 'primereact/menubar'
import { MenuItem } from 'primereact/menuitem';
import * as mdIcons from 'react-icons/md';
import { AddTask } from './Registration/AddTask';
import { Listing } from './Listing/Listing';
import { DialogResult, useDialog } from '@cratis/applications.react/dialogs';
import { Page } from '../../Components/Common';

export const Householdmembers = () => {
    const [AddTaskDialog, showAddTaskDialog] = useDialog(AddTask);

    const menuItems: MenuItem[] = [
        {
            label: 'Add Task',
            icon: mdIcons.MdPersonAdd,
            command: async () => {
                await showAddTaskDialog();
            }
        }
    ];

    return (
        <Page title="Tasks">
            <Menubar model={menuItems} />
            <Listing />
            <AddTaskDialog />
        </Page>
    );
};

import { useState, useEffect } from 'react';
import {
    Button,
    Flex,
    Form,
    Select,
    TextArea,
    Text,
    hubspot,
} from '@hubspot/ui-extensions';
import { useAssociations } from '@hubspot/ui-extensions/crm';

interface Contact {
    id: string;
    firstname: string;
    lastname: string;
    email: string;
}

hubspot.extend(({ context, actions }) => (
    <DealWebhookCard context={context} actions={actions} />
));

const DealWebhookCard = ({ context, actions }: any) => {
    const [selectedContactId, setSelectedContactId] = useState<string>('');
    const [message, setMessage] = useState('');
    const [sending, setSending] = useState(false);

    const WEBHOOK_URL = 'https://webhook.site/webhook';

    // Fetch associated contacts using the hook
    const { results, isLoading, error } = useAssociations({
        toObjectType: 'contacts',
        properties: ['firstname', 'lastname', 'email'],
    });

    // Map results to contacts - properties are nested in 'properties' object
    const contacts: Contact[] = (results || []).map((c: any) => ({
        id: String(c.toObjectId),
        firstname: c.properties?.firstname || '',
        lastname: c.properties?.lastname || '',
        email: c.properties?.email || '',
    }));

    // Set initial selection when contacts are loaded (in useEffect to avoid re-render loop)
    useEffect(() => {
        if (contacts.length > 0 && !selectedContactId) {
            setSelectedContactId(contacts[0].id);
        }
    }, [contacts.length, selectedContactId]);

    const selectedContact = contacts.find(c => c.id === selectedContactId) || contacts[0];

    const handleSubmit = async () => {
        if (!selectedContact) {
            actions.addAlert({
                title: 'Error',
                message: 'No contact selected.',
                type: 'danger',
            });
            return;
        }

        setSending(true);
        try {
            const payload = {
                dealId: context.crm.objectId,
                contactId: selectedContact.id,
                firstname: selectedContact.firstname,
                lastname: selectedContact.lastname,
                email: selectedContact.email,
                message,
            };

            await hubspot.fetch(WEBHOOK_URL, {
                method: 'POST',
                body: JSON.stringify(payload),
            });

            actions.addAlert({
                title: 'Success',
                message: 'Data sent successfully!',
                type: 'success',
            });
            setMessage('');
        } catch (err: any) {
            console.error('Error sending webhook:', err);
            actions.addAlert({
                title: 'Error',
                message: err.message || 'Failed to send data.',
                type: 'danger',
            });
        } finally {
            setSending(false);
        }
    };

    if (isLoading) {
        return <Text>Loading contacts...</Text>;
    }

    if (error) {
        return <Text>Error loading contacts: {String(error)}</Text>;
    }

    if (contacts.length === 0) {
        return (
            <Flex direction="column" gap="md">
                <Text format={{ fontWeight: "bold" }}>
                    No contacts associated with this deal.
                </Text>
            </Flex>
        );
    }

    const contactOptions = contacts.map(c => ({
        label: `${c.firstname} ${c.lastname} (${c.email})`,
        value: c.id,
    }));

    return (
        <Flex direction="column" gap="md">
            <Form>
                {contacts.length > 1 ? (
                    <Select
                        label="Select Contact"
                        name="contact"
                        options={contactOptions}
                        value={selectedContactId}
                        onChange={(value) => setSelectedContactId(value)}
                    />
                ) : (
                    <Text>
                        <Text format={{ fontWeight: "bold" }}>Contact: </Text>
                        {selectedContact?.firstname} {selectedContact?.lastname} ({selectedContact?.email})
                    </Text>
                )}
                <Text>
                    <Text format={{ fontWeight: "bold" }}>First Name: </Text>
                    {selectedContact?.firstname || '-'}
                </Text>
                <Text>
                    <Text format={{ fontWeight: "bold" }}>Last Name: </Text>
                    {selectedContact?.lastname || '-'}
                </Text>
                <Text>
                    <Text format={{ fontWeight: "bold" }}>Email: </Text>
                    {selectedContact?.email || '-'}
                </Text>
                <TextArea
                    label="Message"
                    name="message"
                    value={message}
                    onChange={(value) => setMessage(value)}
                    placeholder="Enter your message here..."
                />
                <Button onClick={handleSubmit} variant="primary" disabled={sending}>
                    {sending ? 'Sending...' : 'Send to Webhook'}
                </Button>
            </Form>
        </Flex>
    );
};

export default DealWebhookCard;

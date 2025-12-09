/**
 * ContactsModule - Contact management (Clients & Vendors)
 * Manages the contacts page, cards, and modal operations
 */
const ContactsModule = {
    // Data storage
    contacts: [],
    summary: null,
    
    // Selected color for new/edit contact
    selectedContactColor: 'hsl(280, 60%, 55%)',
    
    // Edit mode tracking
    editingContactId: null,
    currentViewingContactId: null,
    
    // Tags management
    tags: [],
    maxTags: 8,
    highlightedSuggestionIndex: -1,
    
    // AI Generation state
    isGenerating: false,
    
    tagSuggestions: [
        'enterprise', 'priority', 'vip', 'startup', 'consulting', 'development',
        'maintenance', 'annual', 'monthly', 'recurring', 'infrastructure',
        'software', 'marketing', 'supplies', 'office', 'licenses'
    ],

    /**
     * Initialize contacts module
     */
    init() {
        this.attachEventHandlers();
        this.initTagsInput();
    },

    /**
     * Attach event handlers
     */
    attachEventHandlers() {
        const self = this;

        // Filter tabs
        $('#contactFilters .filter-tab').on('click', function() {
            $('#contactFilters .filter-tab').removeClass('active');
            $(this).addClass('active');
            SoundManager.play('lightPop');
            
            const filter = $(this).data('filter');
            self.render(filter);
        });

        // Contact card click - open view modal
        $(document).on('click', '.contact-card', function() {
            const contactId = $(this).data('id');
            SoundManager.play('lightPop');
            self.openViewModal(contactId);
        });

        // Add Contact button
        $('#addContactBtn, #contactsEmptyAddBtn').on('click', function() {
            self.openAddModal();
        });

        // AI Generate Contact button
        $('#generateContactBtn').on('click', function() {
            if (!self.isGenerating) {
                SoundManager.play('lightPop');
                self.generateRandomContact();
            }
        });

        // Close view modal handlers
        $('#closeViewContactModal, #closeContactModalBtn').on('click', function() {
            self.closeViewModal();
        });

        $('#viewContactModal').on('click', function(e) {
            if ($(e.target).is('#viewContactModal')) {
                self.closeViewModal();
            }
        });

        // Edit button in view modal
        $('#editContactModalBtn').on('click', function() {
            SoundManager.play('lightPop');
            self.openEditModal(self.currentViewingContactId);
        });

        // Delete button in view modal
        $('#deleteContactBtn').on('click', async function() {
            if (confirm('Are you sure you want to delete this contact?')) {
                await self.handleDeleteContact();
            }
        });

        // Close add/edit modal handlers
        $('#closeContactModal, #cancelContactModal').on('click', function() {
            $('#addContactModal').removeClass('active');
            self.editingContactId = null;
        });

        $('#addContactModal').on('click', function(e) {
            if ($(e.target).is('#addContactModal')) {
                $(this).removeClass('active');
                self.editingContactId = null;
            }
        });

        // Contact type selector
        $('input[name="contactType"]').on('change', function() {
            SoundManager.play('tick');
        });

        // Contact status toggle
        $('#contactStatusToggle').on('click', function() {
            $(this).toggleClass('active');
            SoundManager.play('tick');
        });

        // Color swatches
        $('#contactColorSwatches').on('click', '.color-swatch', function() {
            $('#contactColorSwatches .color-swatch').removeClass('selected');
            $(this).addClass('selected');
            self.selectedContactColor = $(this).data('color');
            SoundManager.play('tick');
        });

        // Toggle address section
        $('#toggleAddressSection').on('click', function() {
            const $section = $('#addressFieldsSection');
            const $icon = $(this).find('svg');
            $section.toggleClass('collapsed');
            $icon.toggleClass('rotated');
            SoundManager.play('tick');
        });

        // Submit contact
        $('#submitContact').on('click', async function() {
            await self.handleSubmitContact();
        });

        // Transaction record click in view modal
        $(document).on('click', '.contact-trans-record', function() {
            const transId = $(this).data('id');
            self.closeViewModal();
            $('[data-page="transactions"]').click();
            setTimeout(() => {
                TransactionsModule.openTransactionModal(transId);
            }, 400);
            SoundManager.play('lightPop');
        });
    },

    /**
     * Load contacts data
     */
    async load() {
        try {
            const [contacts, summary] = await Promise.all([
                HamsterAPI.contacts.getAll(),
                HamsterAPI.contacts.getSummary()
            ]);
            this.contacts = contacts;
            this.summary = summary;
            AppState.contacts = contacts;
            this.renderSummary(summary);
        } catch (error) {
            console.error('Failed to load contacts:', error);
            this.contacts = [];
            this.summary = { total: 0, clients: 0, vendors: 0, active: 0 };
        }
        this.render();
    },

    /**
     * Render summary cards
     */
    renderSummary(summary) {
        $('#contactsTotal').text(summary.total);
        $('#contactsClients').text(summary.clients);
        $('#contactsVendors').text(summary.vendors);
        $('#contactsActive').text(summary.active);
    },

    /**
     * Render contact cards
     * @param {string} filter - Filter type ('all', 'client', 'vendor', 'active')
     */
    render(filter = 'all') {
        const $grid = $('.contacts-grid');
        const $empty = $('#contactsEmpty');
        $grid.empty();

        let filteredContacts = [...this.contacts];

        // Apply filter
        if (filter === 'client') {
            filteredContacts = filteredContacts.filter(c => c.type === 'client');
        } else if (filter === 'vendor') {
            filteredContacts = filteredContacts.filter(c => c.type === 'vendor');
        } else if (filter === 'active') {
            filteredContacts = filteredContacts.filter(c => c.status === 'active');
        }

        // Show empty state if no contacts
        if (filteredContacts.length === 0) {
            $grid.hide();
            $empty.addClass('visible');
            return;
        }

        $grid.show();
        $empty.removeClass('visible');

        filteredContacts.forEach((contact, index) => {
            const initial = contact.name.charAt(0).toUpperCase();
            const typeLabel = contact.type.charAt(0).toUpperCase() + contact.type.slice(1);
            const statusClass = contact.status === 'active' ? 'active' : 'inactive';
            const transCount = contact.transactionCount || 0;
            const totalAmount = contact.totalAmount || 0;

            const html = `
                <div class="contact-card" data-id="${contact.id}" style="animation-delay: ${index * 0.05}s">
                    <div class="contact-card-header">
                        <div class="contact-avatar" style="background: linear-gradient(135deg, ${contact.color}, ${AppState.adjustHsl(contact.color, 15)});">
                            ${initial}
                        </div>
                        <span class="contact-type-badge type-${contact.type}">${typeLabel}</span>
                    </div>
                    <div class="contact-card-body">
                        <h4 class="contact-name">${contact.name}</h4>
                        ${contact.company && contact.company !== contact.name ? `<p class="contact-company">${contact.company}</p>` : ''}
                        <p class="contact-email">${contact.email || 'No email'}</p>
                    </div>
                    <div class="contact-card-footer">
                        <span class="contact-status ${statusClass}">
                            <span class="status-dot"></span>
                            ${contact.status}
                        </span>
                        <span class="contact-stats">
                            <span class="stat-item">
                                <svg viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/></svg>
                                ${transCount}
                            </span>
                            <span class="stat-amount ${contact.type === 'client' ? 'income' : 'expense'}">
                                $${totalAmount.toLocaleString()}
                            </span>
                        </span>
                    </div>
                </div>
            `;
            $grid.append(html);
        });
    },

    /**
     * Open view contact modal
     * @param {string} contactId - Contact ID
     */
    async openViewModal(contactId) {
        this.currentViewingContactId = contactId;
        
        try {
            const contact = await HamsterAPI.contacts.getById(contactId);
            
            // Update avatar
            const initial = contact.name.charAt(0).toUpperCase();
            $('#contactModalAvatar')
                .text(initial)
                .css('background', `linear-gradient(135deg, ${contact.color}, ${AppState.adjustHsl(contact.color, 15)})`);
            
            // Update type badge
            const typeLabel = contact.type.charAt(0).toUpperCase() + contact.type.slice(1);
            $('#contactModalType')
                .text(typeLabel)
                .removeClass('type-client type-vendor')
                .addClass(`type-${contact.type}`);
            
            // Update status
            $('#contactModalStatus')
                .removeClass('active inactive')
                .addClass(contact.status)
                .find('.status-text').text(contact.status);
            
            // Update info
            $('#contactModalName').text(contact.name);
            $('#contactModalRole').text(contact.role || contact.company || 'No role specified');
            
            // Contact details
            $('#contactModalEmail').text(contact.email || 'Not provided');
            $('#contactModalPhone').text(contact.phone || 'Not provided');
            $('#contactModalCompany').text(contact.company || 'Not provided');
            $('#contactModalWebsite').text(contact.website || 'Not provided');
            if (contact.website) {
                $('#contactModalWebsite').attr('href', contact.website);
            } else {
                $('#contactModalWebsite').removeAttr('href');
            }
            
            // Address
            if (contact.address && (contact.address.street || contact.address.city)) {
                const addressParts = [];
                if (contact.address.street) addressParts.push(contact.address.street);
                if (contact.address.city) {
                    let cityLine = contact.address.city;
                    if (contact.address.state) cityLine += ', ' + contact.address.state;
                    if (contact.address.zip) cityLine += ' ' + contact.address.zip;
                    addressParts.push(cityLine);
                }
                if (contact.address.country) addressParts.push(contact.address.country);
                $('#contactModalAddress').html(addressParts.join('<br>'));
                $('#contactModalAddressSection').removeClass('hidden');
            } else {
                $('#contactModalAddressSection').addClass('hidden');
            }
            
            // Notes
            if (contact.notes) {
                $('#contactModalNotes').text(contact.notes);
                $('#contactModalNotesSection').removeClass('hidden');
            } else {
                $('#contactModalNotesSection').addClass('hidden');
            }
            
            // Tags
            if (contact.tags && contact.tags.length > 0) {
                const tagsHtml = contact.tags.map((tag, i) => 
                    `<span class="contact-tag" style="animation-delay: ${i * 0.05}s">${tag}</span>`
                ).join('');
                $('#contactModalTags').html(tagsHtml);
                $('#contactModalTagsSection').removeClass('hidden');
            } else {
                $('#contactModalTagsSection').addClass('hidden');
            }
            
            // Stats
            $('#contactModalTransCount').text(contact.transactionCount || 0);
            $('#contactModalTotalAmount').text('$' + (contact.totalAmount || 0).toLocaleString());
            
            // Render transactions
            this.renderContactTransactions(contact.transactions || []);
            
            // Show modal
            $('#viewContactModal').addClass('active');
            $('body').css('overflow', 'hidden');
        } catch (error) {
            console.error('Failed to load contact:', error);
            ToastManager.error('Failed to load contact details');
        }
    },

    /**
     * Close view modal
     */
    closeViewModal() {
        $('#viewContactModal').removeClass('active');
        $('body').css('overflow', '');
    },

    /**
     * Render transactions in view modal
     * @param {Array} transactions - Transaction array
     */
    renderContactTransactions(transactions) {
        const $list = $('#contactTransactionsList');
        const $empty = $('#contactTransactionsEmpty');
        $list.empty();
        
        if (!transactions || transactions.length === 0) {
            $list.hide();
            $empty.show();
            return;
        }
        
        $list.show();
        $empty.hide();
        
        // Show up to 5 recent transactions
        const recentTrans = transactions.slice(0, 5);
        
        recentTrans.forEach((trans, index) => {
            const isIncome = trans.type === 'income';
            const amountPrefix = isIncome ? '+' : '-';
            const iconSvg = isIncome
                ? '<svg viewBox="0 0 24 24"><path d="M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z" fill="currentColor"/></svg>'
                : '<svg viewBox="0 0 24 24"><path d="M16 18l2.29-2.29-4.88-4.88-4 4L2 7.41 3.41 6l6 6 4-4 6.3 6.29L22 12v6z" fill="currentColor"/></svg>';
            
            const html = `
                <div class="contact-trans-record" data-id="${trans.id}" style="animation-delay: ${index * 0.05}s">
                    <span class="trans-icon type-${trans.type}">${iconSvg}</span>
                    <span class="trans-desc">${trans.description}</span>
                    <span class="trans-amount type-${trans.type}">${amountPrefix}$${trans.amount.toLocaleString()}</span>
                    <span class="trans-date">${AppState.formatDate(trans.date)}</span>
                </div>
            `;
            $list.append(html);
        });
        
        if (transactions.length > 5) {
            $list.append(`<div class="view-all-trans">+${transactions.length - 5} more transactions</div>`);
        }
    },

    /**
     * Open add contact modal
     */
    openAddModal() {
        SoundManager.play('lightPop');
        this.editingContactId = null;
        
        // Reset form
        $('#contactFormTitle').text('Add New Contact');
        $('#submitContact').text('Add Contact');
        
        // Clear fields
        $('#contactName').val('');
        $('#contactEmail').val('');
        $('#contactPhone').val('');
        $('#contactCompany').val('');
        $('#contactRole').val('');
        $('#contactWebsite').val('');
        $('#contactNotes').val('');
        
        // Reset type to client
        $('input[name="contactType"][value="client"]').prop('checked', true);
        
        // Reset status to active
        $('#contactStatusToggle').addClass('active');
        
        // Reset address fields
        $('#addressStreet').val('');
        $('#addressCity').val('');
        $('#addressState').val('');
        $('#addressZip').val('');
        $('#addressCountry').val('');
        
        // Collapse address section
        $('#addressFieldsSection').addClass('collapsed');
        $('#toggleAddressSection svg').removeClass('rotated');
        
        // Reset color selection
        $('#contactColorSwatches .color-swatch').removeClass('selected');
        $('#contactColorSwatches .color-swatch').first().addClass('selected');
        this.selectedContactColor = $('#contactColorSwatches .color-swatch').first().data('color');
        
        // Clear tags
        this.clearTagsInput();
        
        $('#addContactModal').addClass('active');
    },

    /**
     * Generate a random contact using AI
     */
    async generateRandomContact() {
        if (this.isGenerating) return;
        
        const $btn = $('#generateContactBtn');
        const $btnText = $btn.find('.btn-generate-text');
        const originalText = $btnText.text();
        
        // Set loading state
        this.isGenerating = true;
        $btn.addClass('generating');
        $btnText.text('Generating...');
        
        // Show hamster spinner overlay
        $('#contactModalLoading').addClass('active');
        
        try {
            const result = await HamsterAPI.ai.generateContact();
            
            if (result.success && result.data) {
                const contact = result.data;
                
                // Populate form fields with animation
                this.populateFormWithAIData(contact);
                
                // Success feedback
                SoundManager.play('heavyPop');
                ToastManager.success(`AI generated a new contact in ${result.attempts} attempt${result.attempts > 1 ? 's' : ''}!`);
                
                // Add success animation to button
                $btn.addClass('success');
                $btnText.text('Generated!');
                
                setTimeout(() => {
                    $btn.removeClass('success');
                    $btnText.text(originalText);
                }, 1500);
            } else {
                throw new Error(result.error || 'Failed to generate contact');
            }
        } catch (error) {
            console.error('AI Generation failed:', error);
            SoundManager.play('tick');
            ToastManager.error(error.message || 'Failed to generate contact. Please try again.');
            
            // Error animation
            $btn.addClass('error');
            $btnText.text('Failed');
            
            setTimeout(() => {
                $btn.removeClass('error');
                $btnText.text(originalText);
            }, 1500);
        } finally {
            this.isGenerating = false;
            $btn.removeClass('generating');
            
            // Hide hamster spinner overlay
            $('#contactModalLoading').removeClass('active');
        }
    },

    /**
     * Populate contact form with AI-generated data
     * @param {object} contact - Generated contact data
     */
    populateFormWithAIData(contact) {
        const self = this;
        
        // Set contact type with animation
        setTimeout(() => {
            $(`input[name="contactType"][value="${contact.type}"]`).prop('checked', true);
            $(`.contact-type-option input[value="${contact.type}"]`).closest('.contact-type-option').find('.contact-type-card').addClass('ai-populated');
            setTimeout(() => $('.contact-type-card').removeClass('ai-populated'), 500);
        }, 0);
        
        // Animate each field population
        const fields = [
            { selector: '#contactName', value: contact.name, delay: 100 },
            { selector: '#contactEmail', value: contact.email, delay: 150 },
            { selector: '#contactPhone', value: contact.phone || '', delay: 200 },
            { selector: '#contactCompany', value: contact.company || '', delay: 250 },
            { selector: '#contactRole', value: contact.role || '', delay: 300 },
            { selector: '#contactWebsite', value: contact.website || '', delay: 350 },
            { selector: '#contactNotes', value: contact.notes || '', delay: 400 }
        ];
        
        fields.forEach(({ selector, value, delay }) => {
            setTimeout(() => {
                const $input = $(selector);
                $input.addClass('ai-populated');
                $input.val(value);
                setTimeout(() => $input.removeClass('ai-populated'), 500);
            }, delay);
        });
        
        // Set address fields with delay (and expand section)
        if (contact.address) {
            setTimeout(() => {
                // Expand address section
                $('#addressFieldsSection').removeClass('collapsed');
                $('#toggleAddressSection svg').addClass('rotated');
                
                const addressFields = [
                    { selector: '#addressStreet', value: contact.address.street || '' },
                    { selector: '#addressCity', value: contact.address.city || '' },
                    { selector: '#addressState', value: contact.address.state || '' },
                    { selector: '#addressZip', value: contact.address.zip || '' },
                    { selector: '#addressCountry', value: contact.address.country || '' }
                ];
                
                addressFields.forEach(({ selector, value }, index) => {
                    setTimeout(() => {
                        const $input = $(selector);
                        $input.addClass('ai-populated');
                        $input.val(value);
                        setTimeout(() => $input.removeClass('ai-populated'), 500);
                    }, index * 50);
                });
            }, 450);
        }
        
        // Set status with delay
        setTimeout(() => {
            if (contact.status === 'active') {
                $('#contactStatusToggle').addClass('active ai-populated');
            } else {
                $('#contactStatusToggle').removeClass('active').addClass('ai-populated');
            }
            setTimeout(() => $('#contactStatusToggle').removeClass('ai-populated'), 500);
        }, 500);
        
        // Set color swatch with delay
        setTimeout(() => {
            if (contact.color) {
                self.selectedContactColor = contact.color;
                $('#contactColorSwatches .color-swatch').removeClass('selected');
                const $matchingSwatch = $(`#contactColorSwatches .color-swatch[data-color="${contact.color}"]`);
                if ($matchingSwatch.length) {
                    $matchingSwatch.addClass('selected ai-populated');
                    setTimeout(() => $matchingSwatch.removeClass('ai-populated'), 500);
                } else {
                    $('#contactColorSwatches .color-swatch').first().addClass('selected');
                }
            }
        }, 550);
        
        // Populate tags with delay
        setTimeout(() => {
            self.tags = [];
            self.renderTagsList();
            
            if (contact.tags && Array.isArray(contact.tags)) {
                contact.tags.forEach((tag, index) => {
                    setTimeout(() => {
                        self.addTag(tag);
                    }, index * 100);
                });
            }
            self.updateAddTagButton();
        }, 600);
    },

    /**
     * Open edit contact modal
     * @param {string} contactId - Contact ID to edit
     */
    openEditModal(contactId) {
        // Close view modal first
        $('#viewContactModal').removeClass('active');
        $('body').css('overflow', '');
        
        const contact = this.contacts.find(c => c.id === contactId);
        if (!contact) return;
        
        this.editingContactId = contactId;
        
        setTimeout(() => {
            SoundManager.play('lightPop');
            
            // Set modal title
            $('#contactFormTitle').text('Edit Contact');
            $('#submitContact').text('Save Changes');
            
            // Populate fields
            $('#contactName').val(contact.name);
            $('#contactEmail').val(contact.email || '');
            $('#contactPhone').val(contact.phone || '');
            $('#contactCompany').val(contact.company || '');
            $('#contactRole').val(contact.role || '');
            $('#contactWebsite').val(contact.website || '');
            $('#contactNotes').val(contact.notes || '');
            
            // Set type
            $(`input[name="contactType"][value="${contact.type}"]`).prop('checked', true);
            
            // Set status
            if (contact.status === 'active') {
                $('#contactStatusToggle').addClass('active');
            } else {
                $('#contactStatusToggle').removeClass('active');
            }
            
            // Set address fields
            if (contact.address) {
                $('#addressStreet').val(contact.address.street || '');
                $('#addressCity').val(contact.address.city || '');
                $('#addressState').val(contact.address.state || '');
                $('#addressZip').val(contact.address.zip || '');
                $('#addressCountry').val(contact.address.country || '');
                
                // Expand address section if any field has value
                if (contact.address.street || contact.address.city) {
                    $('#addressFieldsSection').removeClass('collapsed');
                    $('#toggleAddressSection svg').addClass('rotated');
                }
            }
            
            // Set color
            this.selectedContactColor = contact.color || 'hsl(280, 60%, 55%)';
            $('#contactColorSwatches .color-swatch').removeClass('selected');
            const $matchingSwatch = $(`#contactColorSwatches .color-swatch[data-color="${this.selectedContactColor}"]`);
            if ($matchingSwatch.length) {
                $matchingSwatch.addClass('selected');
            } else {
                $('#contactColorSwatches .color-swatch').first().addClass('selected');
            }
            
            // Set tags
            this.tags = contact.tags ? [...contact.tags] : [];
            this.renderTagsList();
            this.updateAddTagButton();
            
            $('#addContactModal').addClass('active');
        }, 150);
    },

    /**
     * Handle contact form submission
     */
    async handleSubmitContact() {
        const name = $('#contactName').val().trim();
        const email = $('#contactEmail').val().trim();
        const phone = $('#contactPhone').val().trim();
        const company = $('#contactCompany').val().trim();
        const role = $('#contactRole').val().trim();
        const website = $('#contactWebsite').val().trim();
        const notes = $('#contactNotes').val().trim();
        const type = $('input[name="contactType"]:checked').val();
        const status = $('#contactStatusToggle').hasClass('active') ? 'active' : 'inactive';
        
        // Build address object
        const street = $('#addressStreet').val().trim();
        const city = $('#addressCity').val().trim();
        const state = $('#addressState').val().trim();
        const zip = $('#addressZip').val().trim();
        const country = $('#addressCountry').val().trim();
        
        const address = (street || city || state || zip || country) ? {
            street: street || null,
            city: city || null,
            state: state || null,
            zip: zip || null,
            country: country || null
        } : null;
        
        // Validation
        if (!name) {
            ToastManager.warning('Please enter a contact name');
            return;
        }
        
        const contactData = {
            type,
            name,
            email: email || null,
            phone: phone || null,
            company: company || null,
            role: role || null,
            address,
            website: website || null,
            notes: notes || null,
            tags: this.tags,
            color: this.selectedContactColor,
            status
        };
        
        try {
            if (this.editingContactId) {
                // Update existing contact
                await HamsterAPI.contacts.update(this.editingContactId, contactData);
                SoundManager.play('heavyPop');
                ToastManager.success('Contact updated successfully!');
            } else {
                // Create new contact
                await HamsterAPI.contacts.create(contactData);
                SoundManager.play('heavyPop');
                ToastManager.success('Contact added successfully!');
            }
            
            $('#addContactModal').removeClass('active');
            this.editingContactId = null;
            await this.load();
        } catch (error) {
            console.error('Failed to save contact:', error);
            ToastManager.error('Failed to save contact. Please try again.');
        }
    },

    /**
     * Handle delete contact
     */
    async handleDeleteContact() {
        if (!this.currentViewingContactId) return;
        
        try {
            await HamsterAPI.contacts.delete(this.currentViewingContactId);
            SoundManager.play('heavyPop');
            ToastManager.success('Contact deleted successfully!');
            this.closeViewModal();
            await this.load();
        } catch (error) {
            console.error('Failed to delete contact:', error);
            ToastManager.error(error.message || 'Failed to delete contact.');
        }
    },

    /**
     * Initialize tags input handlers
     */
    initTagsInput() {
        const self = this;

        // Add tag button click
        $('#addTagBtn').on('click', function() {
            self.addTagFromInput();
        });

        // Enter key in tag input
        $('#tagInput').on('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                self.addTagFromInput();
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                self.navigateTagSuggestions(1);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                self.navigateTagSuggestions(-1);
            } else if (e.key === 'Escape') {
                self.hideTagSuggestions();
            }
        });

        // Show suggestions on focus
        $('#tagInput').on('focus', function() {
            self.showTagSuggestions($(this).val());
        });

        // Filter suggestions on input
        $('#tagInput').on('input', function() {
            self.showTagSuggestions($(this).val());
        });

        // Hide suggestions on click outside
        $(document).on('click', function(e) {
            if (!$(e.target).closest('.tag-input-wrapper').length) {
                self.hideTagSuggestions();
            }
        });

        // Click on suggestion item
        $(document).on('click', '.tag-suggestion-item:not(.disabled)', function() {
            const tagName = $(this).text().replace('Add "', '').replace('"', '');
            $('#tagInput').val(tagName);
            self.hideTagSuggestions();
            self.addTagFromInput();
        });

        // Remove tag
        $(document).on('click', '.contact-tag-remove', function(e) {
            e.stopPropagation();
            const index = $(this).closest('.contact-tag-item').data('index');
            self.removeTag(index);
        });
    },

    /**
     * Add tag from input
     */
    addTagFromInput() {
        const tagName = $('#tagInput').val().trim().toLowerCase();
        
        if (this.addTag(tagName)) {
            $('#tagInput').val('');
            this.hideTagSuggestions();
        }
    },

    /**
     * Add a tag with validation
     * @param {string} name - Tag name
     * @returns {boolean} Success
     */
    addTag(name) {
        if (!name) return false;
        
        if (this.tags.length >= this.maxTags) {
            SoundManager.play('tick');
            return false;
        }
        
        // Check for duplicates
        if (this.tags.includes(name)) {
            SoundManager.play('tick');
            return false;
        }
        
        this.tags.push(name);
        this.renderTagsList();
        SoundManager.play('lightPop');
        this.updateAddTagButton();
        
        return true;
    },

    /**
     * Remove a tag by index
     * @param {number} index - Tag index
     */
    removeTag(index) {
        const $tag = $(`.contact-tag-item[data-index="${index}"]`);
        $tag.addClass('removing');
        
        SoundManager.play('tick');
        
        setTimeout(() => {
            this.tags.splice(index, 1);
            this.renderTagsList();
            this.updateAddTagButton();
        }, 250);
    },

    /**
     * Render tags list
     */
    renderTagsList() {
        const $container = $('#contactTagsList');
        $container.empty();
        
        this.tags.forEach((tag, index) => {
            const html = `
                <div class="contact-tag-item" data-index="${index}">
                    <span class="contact-tag-name">${tag}</span>
                    <button type="button" class="contact-tag-remove" title="Remove tag">
                        <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                    </button>
                </div>
            `;
            $container.append(html);
        });
    },

    /**
     * Show tag suggestions dropdown
     * @param {string} filter - Filter text
     */
    showTagSuggestions(filter) {
        const $dropdown = $('#tagSuggestions');
        $dropdown.empty();
        
        const filterLower = filter.toLowerCase();
        const existingTags = this.tags;
        
        let suggestions = this.tagSuggestions.filter(s => 
            s.toLowerCase().includes(filterLower)
        );
        
        suggestions = suggestions.slice(0, 6);
        
        if (suggestions.length === 0 && filter) {
            $dropdown.html(`
                <div class="tag-suggestion-item" data-custom="true">
                    Add "${filter}"
                </div>
            `);
        } else {
            suggestions.forEach(suggestion => {
                const isDisabled = existingTags.includes(suggestion.toLowerCase());
                const disabledClass = isDisabled ? 'disabled' : '';
                $dropdown.append(`
                    <div class="tag-suggestion-item ${disabledClass}">
                        ${suggestion}
                    </div>
                `);
            });
        }
        
        this.highlightedSuggestionIndex = -1;
        $dropdown.addClass('active');
    },

    /**
     * Hide tag suggestions dropdown
     */
    hideTagSuggestions() {
        $('#tagSuggestions').removeClass('active');
        this.highlightedSuggestionIndex = -1;
    },

    /**
     * Navigate suggestions with arrow keys
     * @param {number} direction - 1 for down, -1 for up
     */
    navigateTagSuggestions(direction) {
        const $items = $('#tagSuggestions .tag-suggestion-item:not(.disabled)');
        if ($items.length === 0) return;
        
        $items.removeClass('highlighted');
        
        this.highlightedSuggestionIndex += direction;
        
        if (this.highlightedSuggestionIndex < 0) {
            this.highlightedSuggestionIndex = $items.length - 1;
        } else if (this.highlightedSuggestionIndex >= $items.length) {
            this.highlightedSuggestionIndex = 0;
        }
        
        const $highlighted = $items.eq(this.highlightedSuggestionIndex);
        $highlighted.addClass('highlighted');
        
        $('#tagInput').off('keydown.select').on('keydown.select', (e) => {
            if (e.key === 'Enter' && this.highlightedSuggestionIndex >= 0) {
                e.preventDefault();
                $highlighted.click();
            }
        });
    },

    /**
     * Clear tags input state
     */
    clearTagsInput() {
        this.tags = [];
        this.renderTagsList();
        $('#tagInput').val('');
        this.hideTagSuggestions();
        this.updateAddTagButton();
    },

    /**
     * Update add tag button state
     */
    updateAddTagButton() {
        const $btn = $('#addTagBtn');
        if (this.tags.length >= this.maxTags) {
            $btn.prop('disabled', true);
        } else {
            $btn.prop('disabled', false);
        }
    }
};

// Expose globally
window.ContactsModule = ContactsModule;


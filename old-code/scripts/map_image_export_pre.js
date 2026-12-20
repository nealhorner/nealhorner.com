(function() {
    'use strict';

    window.geocodify = function(input, options) {
        var settings = {
            'regionBias': null,
            'viewportBias': null,
            'onSelect': function(ele) {
                alert('Jump to: ' + ele.formatted_address);
            },
            'minimumCharacters': 5,
            'prepSearchString': null,
            'filterResults': null,
            'errorHandler': null,
            'noResultsText': "No results found. Please refine your search.",
            'acceptableAddressTypes': ['street_address', 'route', 'intersection', 'political', 'country', 'administrative_area_level_1', 'administrative_area_level_2', 'administrative_area_level_3 ', 'colloquial_area', 'locality', 'sublocality', 'neighborhood', 'premise', 'subpremise', 'postal_code', 'natural_feature', 'airport', 'park', 'point_of_interest', 'post_box', 'street_number', 'floor', 'room'],
            'keyCodes': {
                UP: 38,
                DOWN: 40,
                DEL: 46,
                TAB: 9,
                RETURN: 13,
                ESC: 27,
                COMMA: 188,
                PAGEUP: 33,
                PAGEDOWN: 34,
                BACKSPACE: 8
            }
        };

        var $input = input,
            dropdownId = input.id + "-dropdown",
            api = {},
            dropdown;

        if (options) {
            Object.keys(options).forEach(function(k) { settings[k] = options[k]; });
        }

        // Ensure that autocomplete is turned off on input field
        $input.setAttribute("autocomplete", "off");
        $input.classList.add("geocodify");

        // Add the dropdown box
        dropdown = document.createElement("div");
        dropdown.id = dropdownId;
        dropdown.className = "geocodify-dropdown";
        dropdown.style.display = "none";
        $input.insertAdjacentElement("afterend", dropdown);

        // Define what will happen when the form is reset
        api.reset = function() {
            dropdown.innerHTML = "";
            dropdown.style.display = "none";
        };

        // Create the bizness for how the geocoder work
        api.previousSearch = null;
        api.searchCache = {};
        api.google = new google.maps.Geocoder();
        api.fetch = function(query, force) {

            if (query === api.previousSearch && force !== true) {
                return false;
            }

            api.previousSearch = query;
            var qLength = query.length,
                params = {
                    'address': query
                };

            if (qLength < settings.minimumCharacters && force !== true) {
                dropdown.innerHTML = "";
                dropdown.style.display = "none";
                return false;
            }

            if (settings.prepSearchString) {
                query = settings.prepSearchString(query);
            }

            if (settings.regionBias) {
                params.region = settings.regionBias;
            }

            if (settings.viewportBias) {
                params.bounds = settings.viewportBias;
            }

            api.google.geocode(params, api.onGeocode(force));

        };

        function select(val) {
            settings.onSelect(val);
            api.reset();
            api.previousSearch = val.formatted_address;
            $input.value = val.formatted_address;
        }

        // The callback that runs after the geocoder returns
        api.onGeocode = function(force) {
            return function(results, status) {
                var keep = [],
                    ul,
                    li;

                api.reset();

                // Handle errors
                if (status !== google.maps.GeocoderStatus.OK) {
                    if (settings.errorHandler) {
                        settings.errorHandler(results, status);
                        return false;
                    }
                }

                // Loop through the results and filter out precision
                // levels we will not accept.
                (results || []).forEach(function(val) {
                    val.types.some(function(type) {
                        if (new RegExp(type).test(settings.acceptableAddressTypes.join("|"))) {
                            keep.push(val);
                            return true;
                        }
                        return false;
                    });
                });

                // Further filter the results if a function has been provided
                if (settings.filterResults) {
                    keep = settings.filterResults(keep);
                }

                if (keep.length === 0) {
                    ul = document.createElement("ul");
                    li = document.createElement("li");
                    li.innerHTML = settings.noResultsText;
                    li.style.cursor = "default";
                    ul.appendChild(li);
                    dropdown.appendChild(ul);
                    dropdown.style.display = "";
                } else if (keep.length === 1 && force) {
                    settings.onSelect(keep[0]);
                    api.reset();
                    api.previousSearch = results[0].formatted_address;
                    $input.value = keep[0].formatted_address;
                } else {
                    ul = document.createElement("ul");
                    keep.forEach(function(val) {
                        var item = document.createElement("li");
                        item.innerHTML = val.formatted_address;
                        item.addEventListener("click", function() { select(val); });
                        item.addEventListener("mouseenter", function() { item.classList.add("selected"); });
                        item.addEventListener("mouseleave", function() { item.classList.remove("selected"); });
                        ul.appendChild(item);
                    });
                    dropdown.appendChild(ul);
                    dropdown.style.display = "";
                }
            };
        };

        // Bind our geocoding operation to the input entry
        $input.addEventListener("keyup", function() {
            api.fetch($input.value, false);
        });

        // Bind dropdown reset to input unfocus
        $input.addEventListener("blur", function() {
            // Small delay so that script can carry out other actions (like selecting a dropdown entry)
            window.setTimeout(api.reset, 200);
        });

        // Bind key up and down events
        $input.addEventListener("keydown", function(event) {
            var resultList = Array.prototype.slice.call(dropdown.querySelectorAll("li")),
                selectedIndex = -1;

            resultList.forEach(function(li, i) {
                if (li.classList.contains("selected")) {
                    selectedIndex = i;
                }
            });

            switch (event.keyCode) {
                case settings.keyCodes.UP:
                    if (selectedIndex >= 0) { resultList[selectedIndex].classList.remove("selected"); }
                    if (selectedIndex - 1 < 0) {
                        break;
                    }
                    resultList[selectedIndex - 1].classList.add("selected");
                    break;
                case settings.keyCodes.DOWN:
                    if (selectedIndex >= 0) { resultList[selectedIndex].classList.remove("selected"); }
                    if (selectedIndex + 1 >= resultList.length) {
                        break;
                    }
                    resultList[selectedIndex + 1].classList.add("selected");
                    break;
                case settings.keyCodes.RETURN:
                    if (selectedIndex >= 0) {
                        resultList[selectedIndex].click();
                    } else {
                        api.fetch($input.value, true);
                    }
                    break;
                default:
                    break;
            }
        });

        return api;
    };
})();
